import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type AuditInput = {
  organizationId: string;
  actorUserId?: string;
  actorAgentId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
};

export function calculateAuditHash(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function canonicalizeAuditPayload(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(canonicalizeAuditPayload).join(",") + "]";
  const record = value as Record<string, unknown>;
  return "{" + Object.keys(record).sort().map((key) => JSON.stringify(key) + ":" + canonicalizeAuditPayload(record[key])).join(",") + "}";
}

function eventPayload(input: AuditInput, sequence: bigint, occurredAt: Date) {
  return canonicalizeAuditPayload({
    organizationId: input.organizationId,
    sequence: sequence.toString(),
    actorUserId: input.actorUserId ?? null,
    actorAgentId: input.actorAgentId ?? null,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId ?? null,
    metadata: input.metadata ?? null,
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
    occurredAt: occurredAt.toISOString(),
  });
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Append an audit event using the caller's transaction so business writes and evidence commit atomically. */
  async recordWithinTransaction(tx: Prisma.TransactionClient, input: AuditInput): Promise<void> {
    await this.append(tx, input);
  }

  /** Backward-compatible name used by the wallet-link module. */
  async recordInTransaction(tx: Prisma.TransactionClient, input: AuditInput): Promise<void> {
    await this.append(tx, input);
  }

  async record(input: AuditInput): Promise<void> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await this.prisma.$transaction(async (tx) => this.append(tx, input), {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
        return;
      } catch (error) {
        const code = (error as { code?: string }).code;
        if ((code !== "P2034" && code !== "P2002") || attempt === 2) throw error;
      }
    }
  }

  private async append(tx: Prisma.TransactionClient, input: AuditInput): Promise<void> {
    const head = await tx.auditChainHead.upsert({
      where: { organizationId: input.organizationId },
      create: { organizationId: input.organizationId },
      update: {},
    });
    const sequence = head.lastSequence + 1n;
    const occurredAt = new Date();
    const previousHash = head.lastHash ?? "GENESIS";
    const eventHash = calculateAuditHash(previousHash + "\n" + eventPayload(input, sequence, occurredAt));

    await tx.auditEvent.create({
      data: {
        organizationId: input.organizationId,
        actorUserId: input.actorUserId,
        actorAgentId: input.actorAgentId,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        metadata: input.metadata,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        sequence,
        previousHash,
        eventHash,
        occurredAt,
      },
    });
    await tx.auditChainHead.update({
      where: { organizationId: input.organizationId },
      data: { lastSequence: sequence, lastHash: eventHash },
    });
  }

  async recordForUserOrganizations(
    userId: string,
    event: Omit<AuditInput, "organizationId" | "actorUserId">,
  ): Promise<void> {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      select: { organizationId: true },
    });
    for (const membership of memberships) {
      await this.record({
        ...event,
        organizationId: membership.organizationId,
        actorUserId: userId,
      });
    }
  }

  async list(
    organizationId: string,
    take = 50,
    beforeSequence?: bigint,
  ) {
    const boundedTake = Math.min(Math.max(take, 1), 100);
    const events = await this.prisma.auditEvent.findMany({
      where: {
        organizationId,
        ...(beforeSequence !== undefined ? { sequence: { lt: beforeSequence } } : {}),
      },
      orderBy: { sequence: "desc" },
      take: boundedTake,
      select: {
        id: true,
        sequence: true,
        actorUserId: true,
        actorAgentId: true,
        action: true,
        resourceType: true,
        resourceId: true,
        metadata: true,
        ipAddress: true,
        userAgent: true,
        occurredAt: true,
        previousHash: true,
        eventHash: true,
      },
    });
    return events.map((event) => ({
      ...event,
      sequence: event.sequence.toString(),
      occurredAt: event.occurredAt.toISOString(),
    }));
  }

  async verify(organizationId: string) {
    const events = await this.prisma.auditEvent.findMany({
      where: { organizationId },
      orderBy: { sequence: "asc" },
      take: 10001,
    });
    if (events.length > 10000) {
      return { verified: false, complete: false, checked: 10000, reason: "AUDIT_CHAIN_EXCEEDS_VERIFICATION_LIMIT" };
    }

    let previousHash = "GENESIS";
    let expectedSequence = 1n;
    for (const event of events) {
      if (event.sequence !== expectedSequence || event.previousHash !== previousHash) {
        return { verified: false, complete: true, checked: Number(expectedSequence - 1n), reason: "CHAIN_LINK_MISMATCH" };
      }
      const input: AuditInput = {
        organizationId: event.organizationId,
        actorUserId: event.actorUserId ?? undefined,
        actorAgentId: event.actorAgentId ?? undefined,
        action: event.action,
        resourceType: event.resourceType,
        resourceId: event.resourceId ?? undefined,
        metadata: event.metadata === null ? undefined : event.metadata as Prisma.InputJsonValue,
        ipAddress: event.ipAddress ?? undefined,
        userAgent: event.userAgent ?? undefined,
      };
      const expectedHash = calculateAuditHash(previousHash + "\n" + eventPayload(input, event.sequence, event.occurredAt));
      if (expectedHash !== event.eventHash) {
        return { verified: false, complete: true, checked: Number(expectedSequence), reason: "EVENT_HASH_MISMATCH" };
      }
      previousHash = event.eventHash;
      expectedSequence += 1n;
    }

    const head = await this.prisma.auditChainHead.findUnique({ where: { organizationId } });
    const headMatches = events.length === 0
      ? !head || head.lastSequence === 0n
      : head?.lastSequence === BigInt(events.length) && head.lastHash === previousHash;
    return {
      verified: headMatches,
      complete: true,
      checked: events.length,
      reason: headMatches ? "CHAIN_VALID" : "CHAIN_HEAD_MISMATCH",
    };
  }
}
