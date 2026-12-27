import {
  BadRequestException, ForbiddenException, HttpException, HttpStatus, Inject, Injectable, NotFoundException, UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { createOpaqueSecret, hashOpaqueSecret } from "../identity/credential-security";

const TOKEN_PREFIX = "aiox_agent_";
const MAX_REQUESTS_PER_MINUTE = 60;
const ALLOWED_SCOPES = ["payments:intents:create"];

@Injectable()
export class AgentCredentialsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async issue(input: {
    organizationId: string; userId: string; agentId: string; label: string; expiresInDays?: number;
  }) {
    const label = input.label.trim();
    const days = input.expiresInDays ?? 30;
    if (!label || label.length > 80) throw new BadRequestException("Credential label must contain 1-80 characters.");
    if (!Number.isInteger(days) || days < 1 || days > 90) {
      throw new BadRequestException("Credential expiry must be between 1 and 90 days.");
    }
    const agent = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId: input.organizationId },
      select: { id: true, status: true },
    });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    if (agent.status !== "ACTIVE") throw new ForbiddenException("Credentials can only be issued to an active agent.");

    const paymentPermission = await this.prisma.agentPermission.findUnique({
      where: { agentId_resource_action: { agentId: input.agentId, resource: "payments", action: "intents:create" } },
      select: { id: true },
    });
    if (!paymentPermission) {
      throw new ForbiddenException("Grant payments:intents:create to this agent before issuing a payment credential.");
    }

    const token = TOKEN_PREFIX + createOpaqueSecret(32);
    const tokenPrefix = token.slice(0, 20);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const credential = await this.prisma.$transaction(async (tx) => {
      const created = await tx.agentCredential.create({
        data: {
          organizationId: input.organizationId, agentId: input.agentId,
          createdByUserId: input.userId, label, tokenPrefix,
          tokenHash: hashOpaqueSecret(token), scopes: ALLOWED_SCOPES, expiresAt,
        },
        select: { id: true, agentId: true, label: true, tokenPrefix: true, scopes: true, expiresAt: true, createdAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_CREDENTIAL_ISSUED", resourceType: "AGENT_CREDENTIAL", resourceId: created.id,
        metadata: { agentId: input.agentId, tokenPrefix, scopes: ALLOWED_SCOPES, expiresAt: expiresAt.toISOString() },
      });
      return created;
    });
    return { credential, token, warning: "Copy this token now. It is shown only once and cannot be recovered." };
  }

  async list(organizationId: string, agentId: string) {
    const agent = await this.prisma.agent.findFirst({ where: { id: agentId, organizationId }, select: { id: true } });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    return this.prisma.agentCredential.findMany({
      where: { organizationId, agentId },
      select: { id: true, label: true, tokenPrefix: true, scopes: true, expiresAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async revoke(input: { organizationId: string; userId: string; agentId: string; credentialId: string }) {
    const credential = await this.prisma.agentCredential.findFirst({
      where: { id: input.credentialId, agentId: input.agentId, organizationId: input.organizationId },
      select: { id: true, revokedAt: true },
    });
    if (!credential) throw new NotFoundException("Agent credential not found.");
    if (credential.revokedAt) return { id: credential.id, revoked: true };
    await this.prisma.$transaction(async (tx) => {
      await tx.agentCredential.update({ where: { id: credential.id }, data: { revokedAt: new Date() } });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_CREDENTIAL_REVOKED", resourceType: "AGENT_CREDENTIAL", resourceId: credential.id,
        metadata: { agentId: input.agentId },
      });
    });
    return { id: credential.id, revoked: true };
  }

  async authenticate(token: string, organizationId: string) {
    if (!token.startsWith(TOKEN_PREFIX) || token.length > 200) throw new UnauthorizedException("Invalid agent credential.");
    const credential = await this.prisma.agentCredential.findUnique({
      where: { tokenHash: hashOpaqueSecret(token) },
      select: {
        id: true, organizationId: true, agentId: true, createdByUserId: true,
        scopes: true, expiresAt: true, revokedAt: true,
        agent: {
          select: {
            status: true, organizationId: true,
            permissions: {
              where: { resource: "payments", action: "intents:create" },
              select: { id: true },
            },
          },
        },
        createdBy: {
          select: {
            status: true,
            memberships: { where: { organizationId }, select: { role: true } },
          },
        },
      },
    });
    const now = new Date();
    const sponsorStillAuthorized = credential?.createdBy.status === "ACTIVE" &&
      credential.createdBy.memberships.some((membership) => membership.role === "OWNER" || membership.role === "ADMIN");
    if (!credential || credential.organizationId !== organizationId ||
        credential.revokedAt || credential.expiresAt <= now ||
        credential.agent.organizationId !== organizationId || credential.agent.status !== "ACTIVE" ||\n        credential.agent.permissions.length === 0 ||
        !sponsorStillAuthorized || !credential.scopes.includes("payments:intents:create")) {
      throw new UnauthorizedException("Agent credential is invalid, expired, revoked, or inactive.");
    }

    const windowStart = new Date(Math.floor(now.getTime() / 60_000) * 60_000);
    await this.prisma.agentCredentialRateLimit.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } } });
    const bucket = await this.prisma.agentCredentialRateLimit.upsert({
      where: { credentialId_windowStart: { credentialId: credential.id, windowStart } },
      create: { credentialId: credential.id, windowStart, requestCount: 1 },
      update: { requestCount: { increment: 1 } },
      select: { requestCount: true },
    });
    if (bucket.requestCount > MAX_REQUESTS_PER_MINUTE) {
      throw new HttpException("Agent credential rate limit exceeded.", HttpStatus.TOO_MANY_REQUESTS);
    }
    await this.prisma.agentCredential.update({ where: { id: credential.id }, data: { lastUsedAt: now } });
    return {
      credentialId: credential.id, organizationId: credential.organizationId,
      agentId: credential.agentId, sponsorUserId: credential.createdByUserId,
    };
  }
}
