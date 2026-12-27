import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

@Injectable()
export class AgentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async list(organizationId: string) {
    return this.prisma.agent.findMany({
      where: { organizationId },
      select: {
        id: true, name: true, description: true, status: true, createdAt: true, updatedAt: true,
        _count: { select: { credentials: true, paymentIntents: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(input: { organizationId: string; userId: string; name: string; description?: string }) {
    const name = input.name.trim();
    const description = input.description?.trim();
    if (!name || name.length > 80) throw new BadRequestException("Agent name must contain 1-80 characters.");
    if (description && description.length > 500) throw new BadRequestException("Agent description must be 500 characters or fewer.");
    const agent = await this.prisma.$transaction(async (tx) => {
      const created = await tx.agent.create({
        data: { organizationId: input.organizationId, createdById: input.userId, name, description, status: "PAUSED" },
        select: { id: true, name: true, description: true, status: true, createdAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_CREATED", resourceType: "AGENT", resourceId: created.id,
        metadata: { name, initialStatus: "PAUSED" },
      });
      return created;
    });
    return agent;
  }

  async setStatus(input: { organizationId: string; userId: string; agentId: string; status: "ACTIVE" | "PAUSED" | "REVOKED" }) {
    const existing = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId: input.organizationId },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException("Agent not found in this organization.");
    if (existing.status === "REVOKED" && input.status !== "REVOKED") {
      throw new BadRequestException("A revoked agent cannot be reactivated. Create a new agent instead.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.agent.update({
        where: { id: existing.id }, data: { status: input.status },
        select: { id: true, name: true, status: true, updatedAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: input.status === "REVOKED" ? "AGENT_REVOKED" : "AGENT_STATUS_CHANGED",
        resourceType: "AGENT", resourceId: existing.id,
        metadata: { previousStatus: existing.status, newStatus: input.status },
      });
      return result;
    });
    return updated;
  }
  async listPermissions(organizationId: string, agentId: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id: agentId, organizationId }, select: { id: true },
    });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    return this.prisma.agentPermission.findMany({
      where: { agentId },
      select: { id: true, resource: true, action: true, constraints: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
  }

  async grantPermission(input: {
    organizationId: string; userId: string; agentId: string; resource: "payments"; action: "intents:create";
  }) {
    const agent = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId: input.organizationId },
      select: { id: true, status: true },
    });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    if (agent.status === "REVOKED") throw new BadRequestException("A revoked agent cannot receive permissions.");
    const permission = await this.prisma.$transaction(async (tx) => {
      const granted = await tx.agentPermission.upsert({
        where: { agentId_resource_action: { agentId: input.agentId, resource: input.resource, action: input.action } },
        create: { agentId: input.agentId, resource: input.resource, action: input.action },
        update: {},
        select: { id: true, agentId: true, resource: true, action: true, createdAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "AGENT_PERMISSION_GRANTED", resourceType: "AGENT", resourceId: input.agentId,
        metadata: { resource: input.resource, action: input.action },
      });
      return granted;
    });
    return permission;
  }

  async revokePermission(input: {
    organizationId: string; userId: string; agentId: string; resource: "payments"; action: "intents:create";
  }) {
    const agent = await this.prisma.agent.findFirst({
      where: { id: input.agentId, organizationId: input.organizationId }, select: { id: true },
    });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");
    const result = await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.agentPermission.deleteMany({
        where: { agentId: input.agentId, resource: input.resource, action: input.action },
      });
      if (deleted.count > 0) {
        await this.audit.recordInTransaction(tx, {
          organizationId: input.organizationId, actorUserId: input.userId,
          action: "AGENT_PERMISSION_REVOKED", resourceType: "AGENT", resourceId: input.agentId,
          metadata: { resource: input.resource, action: input.action },
        });
      }
      return { revoked: deleted.count > 0 };
    });
    return result;
  }
}
