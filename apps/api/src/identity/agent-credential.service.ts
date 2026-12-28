import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import { createOpaqueSecret, hashOpaqueSecret } from "./credential-security";

const TOKEN_PREFIX = "aionx_agent_";
const CREATE_INTENT_SCOPE = "payments:intents:create";
const MAX_TTL_DAYS = 90;

@Injectable()
export class AgentCredentialService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async issue(input: {
    organizationId: string; agentId: string; userId: string; label: string; expiresInDays?: number;
  }) {
    const label = input.label.trim();
    if (!label || label.length > 80) throw new BadRequestException("Credential label must contain 1-80 characters.");
    const days = input.expiresInDays ?? 30;
    if (!Number.isInteger(days) || days < 1 || days > MAX_TTL_DAYS) {
      throw new BadRequestException("expiresInDays must be an integer from 1 to 90.");
    }
    const agent = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId: input.organizationId },
      select: { id: true, status: true },
    });
    if (!agent || agent.status !== "ACTIVE") throw new NotFoundException("Active agent not found in this organization.");
    const token = TOKEN_PREFIX + createOpaqueSecret(32);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const credential = await this.prisma.$transaction(async (tx) => {
      const created = await tx.agentCredential.create({
        data: {
          organizationId: input.organizationId, agentId: input.agentId, createdByUserId: input.userId,
          label, tokenPrefix: token.slice(0, TOKEN_PREFIX.length + 8), tokenHash: hashOpaqueSecret(token),
          scopes: [CREATE_INTENT_SCOPE], expiresAt,
        },
        select: { id: true, agentId: true, label: true, tokenPrefix: true, scopes: true, expiresAt: true, createdAt: true },
      });
      await this.audit.recordWithinTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_CREDENTIAL_ISSUED", resourceType: "AgentCredential", resourceId: created.id,
        metadata: { agentId: input.agentId, scopes: [CREATE_INTENT_SCOPE], expiresAt: expiresAt.toISOString() },
      });
      return created;
    });
    // The raw token is returned exactly once. Only its SHA-256 digest is persisted.
    return { ...credential, token, tokenType: "Bearer" as const };
  }

  async list(organizationId: string, agentId: string) {
    const agent = await this.prisma.agent.findFirst({ where: { id: agentId, organizationId }, select: { id: true } });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    return this.prisma.agentCredential.findMany({
      where: { organizationId, agentId },
      orderBy: { createdAt: "desc" },
      select: { id: true, label: true, tokenPrefix: true, scopes: true, expiresAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
    });
  }

  async revoke(input: { organizationId: string; agentId: string; credentialId: string; userId: string }) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.agentCredential.findFirst({
        where: { id: input.credentialId, agentId: input.agentId, organizationId: input.organizationId },
        select: { id: true, revokedAt: true },
      });
      if (!existing) throw new NotFoundException("Agent credential not found.");
      if (existing.revokedAt) return { id: existing.id, revoked: true };
      await tx.agentCredential.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });
      await this.audit.recordWithinTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_CREDENTIAL_REVOKED", resourceType: "AgentCredential", resourceId: existing.id,
        metadata: { agentId: input.agentId },
      });
      return { id: existing.id, revoked: true };
    });
  }

  async authenticate(token: string) {
    if (typeof token !== "string" || !/^aionx_agent_[A-Za-z0-9_-]{43}$/u.test(token)) {
      throw new UnauthorizedException("Agent authentication required.");
    }
    const credential = await this.prisma.agentCredential.findUnique({
      where: { tokenHash: hashOpaqueSecret(token) },
      select: {
        id: true, organizationId: true, agentId: true, scopes: true, expiresAt: true, revokedAt: true,
        agent: { select: { id: true, status: true } },
      },
    });
    if (!credential || credential.revokedAt || credential.expiresAt.getTime() <= Date.now() ||
        credential.agent.status !== "ACTIVE") {
      throw new UnauthorizedException("Agent authentication required.");
    }
    if (!credential.scopes.includes(CREATE_INTENT_SCOPE)) {
      throw new ForbiddenException("Agent credential lacks the payment-intent creation scope.");
    }
    await this.prisma.agentCredential.update({ where: { id: credential.id }, data: { lastUsedAt: new Date() } });
    return { credentialId: credential.id, organizationId: credential.organizationId, agentId: credential.agentId };
  }
}
