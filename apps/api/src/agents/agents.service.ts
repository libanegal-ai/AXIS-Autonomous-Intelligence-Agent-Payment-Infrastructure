import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const STATUSES = ["ACTIVE", "PAUSED", "REVOKED"] as const;
type AgentStatus = (typeof STATUSES)[number];

function assertStatus(value: unknown): AgentStatus {
  if (typeof value !== "string" || !STATUSES.includes(value as AgentStatus)) {
    throw new ConflictException("Agent status must be ACTIVE, PAUSED or REVOKED.");
  }
  return value as AgentStatus;
}

@Injectable()
export class AgentsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async list(organizationId: string) {
    return this.prisma.agent.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, description: true, status: true, createdAt: true, updatedAt: true },
    });
  }

  async create(organizationId: string, actorUserId: string, input: { name?: unknown; description?: unknown; status?: unknown }) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 120) throw new ConflictException("Agent name must contain 2-120 characters.");
    const description = typeof input.description === "string" ? input.description.trim().slice(0, 500) : null;
    if (input.status !== undefined && input.status !== "PAUSED") {
      throw new ConflictException("New agents must be created PAUSED and activated in a separate audited action.");
    }
    const status: AgentStatus = "PAUSED";
    return this.prisma.$transaction(async (tx) => {
      const agent = await tx.agent.create({ data: { organizationId, createdById: actorUserId, name, description, status } });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_CREATED", resourceType: "AGENT", resourceId: agent.id,
        metadata: { name, status },
      });
      return agent;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async setStatus(organizationId: string, actorUserId: string, agentIdInput: string, statusInput: unknown) {
    if (!UUID_PATTERN.test(agentIdInput)) throw new ConflictException("Invalid agent ID.");
    const status = assertStatus(statusInput);
    return this.prisma.$transaction(async (tx) => {
      const agent = await tx.agent.findFirst({ where: { id: agentIdInput, organizationId }, select: { id: true, status: true } });
      if (!agent) throw new NotFoundException("Agent not found in this organization.");
      if (agent.status === status) return agent;
      if (agent.status === "REVOKED") throw new ConflictException("A REVOKED agent cannot be reactivated.");
      const updated = await tx.agent.update({ where: { id: agent.id }, data: { status } });
      const revokedCredentials = status === "ACTIVE" ? 0 : (await tx.agentCredential.updateMany({
        where: { organizationId, agentId: agent.id, revokedAt: null }, data: { revokedAt: new Date() },
      })).count;
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId, action: "AGENT_STATUS_CHANGED", resourceType: "AGENT", resourceId: agent.id,
        metadata: { previousStatus: agent.status, status, revokedCredentials },
      });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
