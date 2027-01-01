import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { timingSafeEqual } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import { AuthRateLimiter } from "./auth-rate-limiter";
import { hashPassword } from "./credential-security";

export type BootstrapOwnerInput = {
  email: string;
  password: string;
  organizationName: string;
  organizationSlug: string;
};

@Injectable()
export class BootstrapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rateLimiter: AuthRateLimiter,
  ) {}

  async bootstrapOwner(secret: string | undefined, input: BootstrapOwnerInput, ipAddress?: string, userAgent?: string) {
    await this.rateLimiter.consume("bootstrap-owner:" + (ipAddress ?? "unknown"), 3, 15 * 60_000);
    const expectedSecret = process.env.AION_X_BOOTSTRAP_SECRET;
    if (!expectedSecret || expectedSecret.length < 32) {
      throw new NotFoundException("First-owner bootstrap is not enabled.");
    }
    if (typeof secret !== "string") throw new UnauthorizedException("Invalid bootstrap authorization.");
    const expected = Buffer.from(expectedSecret, "utf8");
    const supplied = Buffer.from(secret, "utf8");
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
      throw new UnauthorizedException("Invalid bootstrap authorization.");
    }

    const email = input.email.trim().toLowerCase();
    const organizationName = input.organizationName.trim();
    const organizationSlug = input.organizationSlug.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254) {
      throw new ConflictException("A valid owner email is required.");
    }
    if (!organizationName || organizationName.length > 120) {
      throw new ConflictException("Organization name must contain 1-120 characters.");
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(organizationSlug) || organizationSlug.length > 60) {
      throw new ConflictException("Organization slug must be lowercase letters, numbers and single hyphens (max 60 characters).");
    }
    if (input.password.length < 12 || input.password.length > 1024) {
      throw new ConflictException("Owner password must contain 12-1024 characters.");
    }
    const passwordHash = await hashPassword(input.password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const [userCount, organizationCount] = await Promise.all([
          tx.user.count(),
          tx.organization.count(),
        ]);
        if (userCount !== 0 || organizationCount !== 0) {
          throw new ConflictException("First-owner bootstrap is permanently closed because workspace data already exists.");
        }

        const organization = await tx.organization.create({
          data: { name: organizationName, slug: organizationSlug },
          select: { id: true, name: true, slug: true },
        });
        const owner = await tx.user.create({
          data: { email, passwordHash, status: "ACTIVE" },
          select: { id: true, email: true },
        });
        await tx.membership.create({
          data: { organizationId: organization.id, userId: owner.id, role: "OWNER" },
        });
        await this.audit.recordInTransaction(tx, {
          organizationId: organization.id,
          actorUserId: owner.id,
          action: "FIRST_OWNER_BOOTSTRAPPED",
          resourceType: "ORGANIZATION",
          resourceId: organization.id,
          metadata: { ownerEmail: owner.email, bootstrap: "one-time-empty-database" },
          ipAddress,
          userAgent,
        });
        return { success: true as const, owner, organization };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      const code = (error as { code?: string }).code;
      if (code === "P2002" || code === "P2034") {
        throw new ConflictException("Bootstrap was already completed or another request initialized the workspace.");
      }
      throw error;
    }
  }
}
