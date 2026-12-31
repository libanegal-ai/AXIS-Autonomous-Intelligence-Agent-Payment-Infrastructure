import { ConflictException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { hashPassword } from "../identity/credential-security";

type BootstrapInput = { email: string; password: string; organizationName: string; organizationSlug: string };

@Injectable()
export class BootstrapService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async createFirstOwner(input: BootstrapInput, ipAddress?: string, userAgent?: string) {
    const configuredSecret = process.env.AION_X_BOOTSTRAP_SECRET;
    if (!configuredSecret || configuredSecret.length < 32) {
      throw new ServiceUnavailableException("First-owner bootstrap is not configured.");
    }
    const email = input.email.trim().toLowerCase();
    const organizationName = input.organizationName.trim();
    const organizationSlug = input.organizationSlug.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254) {
      throw new ConflictException("A valid owner email is required.");
    }
    if (input.password.length < 12 || input.password.length > 1024) {
      throw new ConflictException("Password must contain between 12 and 1024 characters.");
    }
    if (organizationName.length < 2 || organizationName.length > 100 ||
        !/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/u.test(organizationSlug)) {
      throw new ConflictException("Organization name or slug is invalid.");
    }

    const passwordHash = await hashPassword(input.password);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const [users, organizations] = await Promise.all([
            tx.user.count(),
            tx.organization.count(),
          ]);
          if (users !== 0 || organizations !== 0) {
            throw new ConflictException("First-owner bootstrap is permanently closed because the database is no longer empty.");
          }
          const owner = await tx.user.create({
            data: { email, passwordHash, status: "ACTIVE" },
            select: { id: true, email: true },
          });
          const organization = await tx.organization.create({
            data: { name: organizationName, slug: organizationSlug },
            select: { id: true, name: true, slug: true },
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
            metadata: { ownerEmail: owner.email, bootstrapMethod: "one-time-empty-database" },
            ipAddress: ipAddress?.slice(0, 64),
            userAgent: userAgent?.slice(0, 512),
          });
          return { success: true as const, owner, organization };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "P2034" && attempt < 2) continue;
        throw error;
      }
    }
    throw new ConflictException("First-owner bootstrap could not complete; retry once.");
  }
}
