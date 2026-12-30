import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import {
  createOpaqueSecret,
  hashOpaqueSecret,
  verifyPassword,
  matchTotpStep,
  generateTotpSecret,
  encryptMfaSecret,
  decryptMfaSecret,
  generateRecoveryCodes,
} from "./credential-security";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async login(input: {
    email: string;
    password: string;
    totpCode?: string;
    recoveryCode?: string;
    userAgent?: string;
    ipAddress?: string;
  }): Promise<{ accessToken: string; tokenType: "Bearer"; expiresAt: string }> {
    const email = input.email.trim().toLowerCase();
    if (!email || email.length > 254 || input.password.length > 1024) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true },
    });

    const passwordValid = user
      ? await verifyPassword(input.password, user.passwordHash)
      : false;

    if (!user || !passwordValid || user.status !== "ACTIVE") {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const mfa = await this.prisma.mfaCredential.findUnique({
      where: { userId: user.id },
      include: { recoveryCodes: { where: { usedAt: null }, select: { id: true, codeHash: true } } },
    });
    if (mfa?.enabledAt) {
      let mfaValid = false;
      if (input.totpCode) {
        const step = matchTotpStep(decryptMfaSecret(mfa.encryptedSecret), input.totpCode);
        if (step !== null) {
          const consumed = await this.prisma.mfaCredential.updateMany({
            where: { id: mfa.id, OR: [{ lastTotpStep: null }, { lastTotpStep: { lt: step } }] },
            data: { lastTotpStep: step },
          });
          mfaValid = consumed.count === 1;
        }
      } else if (input.recoveryCode) {
        const digest = hashOpaqueSecret(input.recoveryCode.trim().toUpperCase());
        const match = mfa.recoveryCodes.find((code) => code.codeHash === digest);
        if (match) {
          const consumed = await this.prisma.mfaRecoveryCode.updateMany({ where: { id: match.id, usedAt: null }, data: { usedAt: new Date() } });
          mfaValid = consumed.count === 1;
        }
      }
      if (!mfaValid) throw new UnauthorizedException("Invalid email, password or MFA code.");
    }

    const accessToken = createOpaqueSecret(32);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.authSession.create({
      data: {
        userId: user.id,
        tokenHash: hashOpaqueSecret(accessToken),
        expiresAt,
        userAgent: input.userAgent?.slice(0, 512),
        ipAddress: input.ipAddress?.slice(0, 64),
      },
    });

    await this.audit.recordForUserOrganizations(user.id, { action: "AUTH_LOGIN_SUCCEEDED", resourceType: "AUTH_SESSION", metadata: { expiresAt: expiresAt.toISOString() }, ipAddress: input.ipAddress, userAgent: input.userAgent });
    return { accessToken, tokenType: "Bearer", expiresAt: expiresAt.toISOString() };
  }

  async authenticate(accessToken: string): Promise<{ id: string; email: string }> {
    if (!accessToken || accessToken.length > 256) {
      throw new UnauthorizedException("Authentication required.");
    }
    const session = await this.prisma.authSession.findUnique({
      where: { tokenHash: hashOpaqueSecret(accessToken) },
      select: {
        id: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { id: true, email: true, status: true } },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() ||
      session.user.status !== "ACTIVE"
    ) {
      throw new UnauthorizedException("Authentication required.");
    }

    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });
    return { id: session.user.id, email: session.user.email };
  }


  async listOrganizations(accessToken: string) {
    const user = await this.authenticate(accessToken);
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id },
      select: {
        role: true,
        createdAt: true,
        organization: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return memberships.map((membership) => ({
      ...membership.organization,
      role: membership.role,
      joinedAt: membership.createdAt.toISOString(),
    }));
  }

  async startMfa(accessToken: string): Promise<{ secret: string; otpauthUrl: string }> {
    const user = await this.authenticate(accessToken);
    const existing = await this.prisma.mfaCredential.findUnique({ where: { userId: user.id } });
    if (existing?.enabledAt) throw new UnauthorizedException("MFA is already enabled.");
    const secret = generateTotpSecret();
    await this.prisma.mfaCredential.upsert({
      where: { userId: user.id },
      create: { userId: user.id, encryptedSecret: encryptMfaSecret(secret) },
      update: { encryptedSecret: encryptMfaSecret(secret), enabledAt: null, lastTotpStep: null },
    });
    const label = encodeURIComponent("AION X:" + user.email);
    const issuer = encodeURIComponent("AION X");
    return {
      secret,
      otpauthUrl: "otpauth://totp/" + label + "?secret=" + secret + "&issuer=" + issuer + "&algorithm=SHA1&digits=6&period=30",
    };
  }

  async confirmMfa(accessToken: string, code: string): Promise<{ enabled: true; recoveryCodes: string[] }> {
    const user = await this.authenticate(accessToken);
    const credential = await this.prisma.mfaCredential.findUnique({ where: { userId: user.id } });
    if (!credential || credential.enabledAt) throw new UnauthorizedException("MFA setup is not pending.");
    const step = matchTotpStep(decryptMfaSecret(credential.encryptedSecret), code);
    if (step === null) throw new UnauthorizedException("Invalid MFA code.");
    const recoveryCodes = generateRecoveryCodes(10);
    await this.prisma.$transaction(async (tx) => {
      const enabled = await tx.mfaCredential.updateMany({
        where: { id: credential.id, enabledAt: null, OR: [{ lastTotpStep: null }, { lastTotpStep: { lt: step } }] },
        data: { enabledAt: new Date(), lastTotpStep: step },
      });
      if (enabled.count !== 1) throw new UnauthorizedException("MFA code has already been used.");
      await tx.mfaRecoveryCode.createMany({
        data: recoveryCodes.map((recoveryCode) => ({
          credentialId: credential.id,
          codeHash: hashOpaqueSecret(recoveryCode),
        })),
      });
      await tx.authSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    await this.audit.recordForUserOrganizations(user.id, { action: "MFA_ENABLED", resourceType: "MFA_CREDENTIAL" });
    return { enabled: true, recoveryCodes };
  }

  async disableMfa(accessToken: string, password: string, code: string): Promise<{ disabled: true }> {
    const user = await this.authenticate(accessToken);
    const record = await this.prisma.user.findUnique({
      where: { id: user.id }, select: { passwordHash: true },
    });
    const credential = await this.prisma.mfaCredential.findUnique({ where: { userId: user.id } });
    if (!record || !(await verifyPassword(password, record.passwordHash)) || !credential?.enabledAt) {
      throw new UnauthorizedException("Reauthentication failed.");
    }
    const step = matchTotpStep(decryptMfaSecret(credential.encryptedSecret), code);
    if (step === null) throw new UnauthorizedException("Reauthentication failed.");
    const consumed = await this.prisma.mfaCredential.updateMany({
      where: { id: credential.id, enabledAt: { not: null }, OR: [{ lastTotpStep: null }, { lastTotpStep: { lt: step } }] },
      data: { lastTotpStep: step },
    });
    if (consumed.count !== 1) throw new UnauthorizedException("Reauthentication failed.");
    await this.prisma.$transaction([
      this.prisma.mfaCredential.delete({ where: { id: credential.id } }),
      this.prisma.authSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.recordForUserOrganizations(user.id, { action: "MFA_DISABLED", resourceType: "MFA_CREDENTIAL" });
    return { disabled: true };
  }

  async logout(accessToken: string): Promise<{ success: true }> {
    if (accessToken && accessToken.length <= 256) {
      const session = await this.prisma.authSession.findUnique({ where: { tokenHash: hashOpaqueSecret(accessToken) }, select: { userId: true } });
      await this.prisma.authSession.updateMany({
        where: {
          tokenHash: hashOpaqueSecret(accessToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      if (session) await this.audit.recordForUserOrganizations(session.userId, { action: "AUTH_LOGOUT", resourceType: "AUTH_SESSION" });
    }
    return { success: true };
  }
}
