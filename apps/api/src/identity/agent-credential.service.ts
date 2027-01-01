import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import { hashOpaqueSecret } from "./credential-security";
import { AuthRateLimiter } from "./auth-rate-limiter";

const CREDENTIAL_SCOPE = "payment_intents:create";
const TOKEN_PATTERN = /^aionx_ag_[A-Za-z0-9_-]{43}$/u;

@Injectable()
export class AgentCredentialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rateLimiter: AuthRateLimiter,
  ) {}

  async issue(organizationId: string, actorUserId: string, input: { agentId: string; label: string; ttlDays: number }) {
    if (!Number.isInteger(input.ttlDays) || input.ttlDays < 1 || input.ttlDays > 90) {
      throw new ConflictException("Credential lifetime must be between 1 and 90 days.");
    }
    const label = input.label.trim();
    if (!label || label.length > 80) throw new ConflictException("Credential label must contain 1-80 characters.");
    const agent = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!agent) throw new NotFoundException("An active agent in this organization is required.");
    const token = "aionx_ag_" + randomBytes(32).toString("base64url");
    const tokenHash = hashOpaqueSecret(token);
    const expiresAt = new Date(Date.now() + input.ttlDays * 24 * 60 * 60 * 1000);
    const credential = await this.prisma.$transaction(async (tx) => {
      const created = await tx.agentCredential.create({
        data: {
          organizationId, agentId: agent.id, issuedByUserId: actorUserId,
          label, tokenHash, scopes: [CREDENTIAL_SCOPE], expiresAt,
        },
        select: { id: true, agentId: true, label: true, scopes: true, expiresAt: true, activatedAt: true, createdAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREDENTIAL_ISSUED",
        resourceType: "AGENT_CREDENTIAL", resourceId: created.id,
        metadata: { agentId: agent.id, label, scopes: [CREDENTIAL_SCOPE], expiresAt: expiresAt.toISOString() },
      });
      return created;
    });
    // The raw credential is returned once. Only its SHA-256 digest is persisted.
    return { ...credential, credential: token, secretShownOnce: true };
  }

  async activate(organizationId: string, actorUserId: string, credentialId: string) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.agentCredential.findFirst({ where: { id: credentialId, organizationId } });
      if (!current) throw new NotFoundException("Agent credential not found.");
      if (current.revokedAt || current.expiresAt <= now) throw new ConflictException("Expired or revoked credentials cannot be activated.");
      const agent = await tx.agent.findFirst({ where: { id: current.agentId, organizationId, status: "ACTIVE" }, select: { id: true } });
      if (!agent) throw new ForbiddenException("Agent must be active before its credential can be activated.");
      if (current.activatedAt) throw new ConflictException("Credential is already active.");
      const updated = await tx.agentCredential.update({
        where: { id: current.id }, data: { activatedAt: now },
        select: { id: true, agentId: true, label: true, scopes: true, expiresAt: true, activatedAt: true, revokedAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREDENTIAL_ACTIVATED",
        resourceType: "AGENT_CREDENTIAL", resourceId: current.id,
        metadata: { agentId: current.agentId, scopes: current.scopes },
      });
      return updated;
    });
  }

  async revoke(organizationId: string, actorUserId: string, credentialId: string) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.agentCredential.findFirst({ where: { id: credentialId, organizationId } });
      if (!current) throw new NotFoundException("Agent credential not found.");
      if (current.revokedAt) return { id: current.id, revoked: true, alreadyRevoked: true };
      await tx.agentCredential.update({ where: { id: current.id }, data: { revokedAt: new Date() } });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREDENTIAL_REVOKED",
        resourceType: "AGENT_CREDENTIAL", resourceId: current.id,
        metadata: { agentId: current.agentId },
      });
      return { id: current.id, revoked: true, alreadyRevoked: false };
    });
  }

  async list(organizationId: string) {
    return this.prisma.agentCredential.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, agentId: true, issuedByUserId: true, label: true, scopes: true,
        expiresAt: true, activatedAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
    });
  }

  async authenticate(token: string) {
    if (!TOKEN_PATTERN.test(token)) throw new UnauthorizedException("Agent credential authentication required.");
    const tokenHash = hashOpaqueSecret(token);
    const credential = await this.prisma.agentCredential.findUnique({
      where: { tokenHash },
      select: { id: true, organizationId: true, agentId: true, issuedByUserId: true, scopes: true,
        expiresAt: true, activatedAt: true, revokedAt: true,
        agent: { select: { status: true } } },
    });
    const now = new Date();
    if (!credential || !credential.activatedAt || credential.revokedAt ||
        credential.expiresAt <= now || credential.agent.status !== "ACTIVE" ||
        !credential.scopes.includes(CREDENTIAL_SCOPE)) {
      throw new UnauthorizedException("Agent credential is inactive, expired, revoked or insufficiently scoped.");
    }
    const [membership, issuer] = await Promise.all([
      this.prisma.membership.findUnique({
        where: { organizationId_userId: { organizationId: credential.organizationId, userId: credential.issuedByUserId } },
        select: { userId: true },
      }),
      this.prisma.user.findUnique({ where: { id: credential.issuedByUserId }, select: { status: true } }),
    ]);
    if (!membership || issuer?.status !== "ACTIVE") {
      throw new UnauthorizedException("The credential issuer no longer has active organization access.");
    }
    await this.rateLimiter.consume("agent-credential:" + credential.id, 60, 60_000);
    const consumed = await this.prisma.agentCredential.updateMany({
      where: { id: credential.id, activatedAt: { not: null }, revokedAt: null, expiresAt: { gt: now } },
      data: { lastUsedAt: now },
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException("Agent credential was revoked or expired during authentication.");
    }
    return {
      credentialId: credential.id,
      organizationId: credential.organizationId,
      agentId: credential.agentId,
      issuedByUserId: credential.issuedByUserId,
    };
  }
}
