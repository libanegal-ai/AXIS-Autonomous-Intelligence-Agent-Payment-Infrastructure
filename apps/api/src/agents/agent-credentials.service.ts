import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createOpaqueSecret, hashOpaqueSecret } from "../identity/credential-security";
import { AuditService } from "../identity/audit.service";
import { PrismaService } from "../prisma/prisma.service";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

@Injectable()
export class AgentCredentialsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async issue(organizationId: string, actorUserId: string, agentId: string, input: { name?: unknown; expiresInDays?: unknown }) {
    if (!UUID_PATTERN.test(agentId)) throw new ConflictException("Invalid agent ID.");
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 80) throw new ConflictException("Credential name must contain 2-80 characters.");
    const expiresInDays = input.expiresInDays;
    if (!Number.isInteger(expiresInDays) || (expiresInDays as number) < 1 || (expiresInDays as number) > 90) {
      throw new ConflictException("Credential expiry must be an integer from 1 to 90 days.");
    }

    const token = "aionx_agent_" + createOpaqueSecret(32);
    const tokenHash = hashOpaqueSecret(token);
    const expiresAt = new Date(Date.now() + (expiresInDays as number) * 24 * 60 * 60 * 1000);

    const credential = await this.prisma.$transaction(async (tx) => {
      const agent = await tx.agent.findFirst({
        where: { id: agentId, organizationId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!agent) throw new ConflictException("Credentials can only be issued to an ACTIVE agent in this organization.");
      const created = await tx.agentCredential.create({
        data: { organizationId, agentId, createdByUserId: actorUserId, name, tokenHash, expiresAt },
        select: { id: true, name: true, agentId: true, expiresAt: true, createdAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREDENTIAL_ISSUED",
        resourceType: "AGENT_CREDENTIAL", resourceId: created.id,
        metadata: { agentId, name, expiresAt: expiresAt.toISOString(), scopes: ["payment_intent:create"] },
      });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    // The opaque credential is returned once and is never persisted in plaintext.
    return { credential, token, warning: "Copy this token now. It cannot be retrieved again." };
  }

  async list(organizationId: string, agentId: string) {
    if (!UUID_PATTERN.test(agentId)) throw new ConflictException("Invalid agent ID.");
    const agent = await this.prisma.agent.findFirst({ where: { id: agentId, organizationId }, select: { id: true } });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    return this.prisma.agentCredential.findMany({
      where: { organizationId, agentId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, expiresAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
    });
  }

  async revoke(organizationId: string, actorUserId: string, agentId: string, credentialId: string) {
    if (!UUID_PATTERN.test(agentId) || !UUID_PATTERN.test(credentialId)) throw new ConflictException("Invalid agent or credential ID.");
    return this.prisma.$transaction(async (tx) => {
      const credential = await tx.agentCredential.findFirst({
        where: { id: credentialId, organizationId, agentId },
        select: { id: true, revokedAt: true, name: true },
      });
      if (!credential) throw new NotFoundException("Credential not found for this agent.");
      if (credential.revokedAt) return credential;
      const revoked = await tx.agentCredential.update({
        where: { id: credential.id }, data: { revokedAt: new Date() },
        select: { id: true, name: true, revokedAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREDENTIAL_REVOKED",
        resourceType: "AGENT_CREDENTIAL", resourceId: credential.id,
        metadata: { agentId, name: credential.name },
      });
      return revoked;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
