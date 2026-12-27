import { HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import {
  createOpaqueSecret,
  hashOpaqueSecret,
  verifyPassword,
  verifyTotp,
  generateTotpSecret,
  encryptMfaSecret,
  decryptMfaSecret,
  generateRecoveryCodes,
} from "./credential-security";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 60_000;
const LOGIN_IP_LIMIT = 120;
const LOGIN_ACCOUNT_FAILURE_LIMIT = 10;

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private loginBucketHash(scope: "ip" | "account", value: string): string {
    return createHash("sha256").update(`aion-x-login:${scope}:${value}`, "utf8").digest("hex");
  }

  private loginWindowStart(now = Date.now()): Date {
    return new Date(Math.floor(now / LOGIN_WINDOW_MS) * LOGIN_WINDOW_MS);
  }

  private async readLoginBucket(keyHash: string, windowStart: Date): Promise<number> {
    const rows = await this.prisma.$queryRawUnsafe<Array<{ attempt_count: number }>>(
      `SELECT "attempt_count" FROM "auth_login_rate_limits"
       WHERE "bucket_hash" = $1 AND "window_start" = $2`,
      keyHash,
      windowStart,
    );
    return Number(rows[0]?.attempt_count ?? 0);
  }

  private async incrementLoginBucket(keyHash: string, windowStart: Date): Promise<number> {
    const rows = await this.prisma.$queryRawUnsafe<Array<{ attempt_count: number }>>(
      `WITH cleanup AS (
         DELETE FROM "auth_login_rate_limits"
         WHERE "window_start" < CURRENT_TIMESTAMP - INTERVAL '24 hours'
       )
       INSERT INTO "auth_login_rate_limits" ("bucket_hash", "window_start", "attempt_count")
       VALUES ($1, $2, 1)
       ON CONFLICT ("bucket_hash", "window_start")
       DO UPDATE SET "attempt_count" = "auth_login_rate_limits"."attempt_count" + 1
       RETURNING "attempt_count"`,
      keyHash,
      windowStart,
    );
    return Number(rows[0]?.attempt_count ?? 0);
  }

  private async enforceLoginRateLimit(email: string, ipAddress: string | undefined): Promise<Date> {
    const windowStart = this.loginWindowStart();
    if (ipAddress && ipAddress.length <= 64) {
      const ipCount = await this.incrementLoginBucket(this.loginBucketHash("ip", ipAddress), windowStart);
      if (ipCount > LOGIN_IP_LIMIT) {
        throw new HttpException("Too many login attempts. Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
      }
    }
    const accountCount = await this.readLoginBucket(this.loginBucketHash("account", email), windowStart);
    if (accountCount >= LOGIN_ACCOUNT_FAILURE_LIMIT) {
      throw new HttpException("Too many login attempts for this account. Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
    }
    return windowStart;
  }

  private async recordFailedLogin(email: string, windowStart: Date): Promise<void> {
    const count = await this.incrementLoginBucket(this.loginBucketHash("account", email), windowStart);
    if (count > LOGIN_ACCOUNT_FAILURE_LIMIT) {
      throw new HttpException("Too many login attempts for this account. Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private async clearFailedLoginCount(email: string, windowStart: Date): Promise<void> {
    await this.prisma.$executeRawUnsafe(
      `DELETE FROM "auth_login_rate_limits" WHERE "bucket_hash" = $1 AND "window_start" = $2`,
      this.loginBucketHash("account", email),
      windowStart,
    );
  }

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
    const loginWindow = await this.enforceLoginRateLimit(email, input.ipAddress);

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true },
    });

    const passwordValid = user
      ? await verifyPassword(input.password, user.passwordHash)
      : false;

    if (!user || !passwordValid || user.status !== "ACTIVE") {
      await this.recordFailedLogin(email, loginWindow);
      throw new UnauthorizedException("Invalid email or password.");
    }

    const mfa = await this.prisma.mfaCredential.findUnique({
      where: { userId: user.id },
      include: { recoveryCodes: { where: { usedAt: null }, select: { id: true, codeHash: true } } },
    });
    if (mfa?.enabledAt) {
      let mfaValid = false;
      if (input.totpCode) {
        mfaValid = verifyTotp(decryptMfaSecret(mfa.encryptedSecret), input.totpCode);
      } else if (input.recoveryCode) {
        const digest = hashOpaqueSecret(input.recoveryCode.trim().toUpperCase());
        const match = mfa.recoveryCodes.find((code) => code.codeHash === digest);
        if (match) {
          const consumed = await this.prisma.mfaRecoveryCode.updateMany({ where: { id: match.id, usedAt: null }, data: { usedAt: new Date() } });
          mfaValid = consumed.count === 1;
        }
      }
      if (!mfaValid) {
        await this.recordFailedLogin(email, loginWindow);
        throw new UnauthorizedException("Invalid email, password or MFA code.");
      }
    }

    await this.clearFailedLoginCount(email, loginWindow);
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
      update: { encryptedSecret: encryptMfaSecret(secret), enabledAt: null },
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
    if (!verifyTotp(decryptMfaSecret(credential.encryptedSecret), code)) {
      throw new UnauthorizedException("Invalid MFA code.");
    }
    const recoveryCodes = generateRecoveryCodes(10);
    await this.prisma.$transaction(async (tx) => {
      await tx.mfaCredential.update({ where: { id: credential.id }, data: { enabledAt: new Date() } });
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

  async disableMfa(accessToken: string, password: string, code?: string, recoveryCode?: string): Promise<{ disabled: true }> {
    const user = await this.authenticate(accessToken);
    const record = await this.prisma.user.findUnique({
      where: { id: user.id }, select: { passwordHash: true },
    });
    const credential = await this.prisma.mfaCredential.findUnique({ where: { userId: user.id } });
    if (!record || !(await verifyPassword(password, record.passwordHash)) || !credential?.enabledAt ||
        (Boolean(code) === Boolean(recoveryCode))) {
      throw new UnauthorizedException("Reauthentication failed.");
    }

    const normalizedRecoveryCode = recoveryCode?.trim().toUpperCase();
    const totpValid = code
      ? /^\d{6}$/u.test(code) && verifyTotp(decryptMfaSecret(credential.encryptedSecret), code)
      : false;
    if (code && !totpValid) throw new UnauthorizedException("Reauthentication failed.");
    if (recoveryCode && !/^[A-F0-9]{32}$/u.test(normalizedRecoveryCode ?? "")) {
      throw new UnauthorizedException("Reauthentication failed.");
    }

    await this.prisma.$transaction(async (tx) => {
      if (normalizedRecoveryCode) {
        const consumed = await tx.mfaRecoveryCode.updateMany({
          where: {
            credentialId: credential.id,
            codeHash: hashOpaqueSecret(normalizedRecoveryCode),
            usedAt: null,
          },
          data: { usedAt: new Date() },
        });
        if (consumed.count !== 1) throw new UnauthorizedException("Reauthentication failed.");
      }
      await tx.mfaCredential.delete({ where: { id: credential.id } });
      await tx.authSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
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
