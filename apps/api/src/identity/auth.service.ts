import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  createOpaqueSecret,
  hashOpaqueSecret,
  verifyPassword,
} from "./credential-security";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(input: {
    email: string;
    password: string;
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

  async logout(accessToken: string): Promise<{ success: true }> {
    if (accessToken && accessToken.length <= 256) {
      await this.prisma.authSession.updateMany({
        where: {
          tokenHash: hashOpaqueSecret(accessToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }
    return { success: true };
  }
}
