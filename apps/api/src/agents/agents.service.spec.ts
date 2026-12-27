import assert from "node:assert/strict";
import test from "node:test";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { AgentsService } from "./agents.service";

function serviceWith(prisma: Record<string, unknown>, audit: { recordInTransaction: (_tx: unknown, event: { action: string }) => Promise<unknown> } = { recordInTransaction: async () => undefined }) {
  return new AgentsService(prisma as unknown as PrismaService, audit as unknown as AuditService);
}

test("permission grant is scoped to the organisation and writes an audit event", async () => {
  let upsertArgs: unknown;
  let auditAction = "";
  const tx = {
    agentPermission: {
      upsert: async (args: unknown) => {
        upsertArgs = args;
        return { id: "permission-1", agentId: "agent-1", resource: "payments", action: "intents:create", createdAt: new Date(0) };
      },
    },
  };
  const prisma = {
    agent: { findFirst: async () => ({ id: "agent-1", status: "ACTIVE" }) },
    $transaction: async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
  };
  const service = serviceWith(prisma, { recordInTransaction: async (_tx: unknown, event: { action: string }) => { auditAction = event.action; } });
  const result = await service.grantPermission({
    organizationId: "org-1", userId: "user-1", agentId: "agent-1", resource: "payments", action: "intents:create",
  });
  assert.equal(result.id, "permission-1");
  assert.equal(auditAction, "AGENT_PERMISSION_GRANTED");
  assert.ok(upsertArgs);
});

test("permission grant rejects an agent outside the caller organisation", async () => {
  const service = serviceWith({ agent: { findFirst: async () => null } });
  await assert.rejects(
    service.grantPermission({
      organizationId: "org-a", userId: "user-a", agentId: "agent-b", resource: "payments", action: "intents:create",
    }),
    (error: unknown) => error instanceof NotFoundException,
  );
});

test("revoked agents cannot receive permissions", async () => {
  const service = serviceWith({ agent: { findFirst: async () => ({ id: "agent-1", status: "REVOKED" }) } });
  await assert.rejects(
    service.grantPermission({
      organizationId: "org-1", userId: "user-1", agentId: "agent-1", resource: "payments", action: "intents:create",
    }),
    (error: unknown) => error instanceof BadRequestException,
  );
});

test("permission revocation removes the grant and records an audit event", async () => {
  let auditAction = "";
  let deletedWhere: unknown;
  const tx = {
    agentPermission: { deleteMany: async (args: unknown) => { deletedWhere = args; return { count: 1 }; } },
  };
  const prisma = {
    agent: { findFirst: async () => ({ id: "agent-1" }) },
    $transaction: async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
  };
  const service = serviceWith(prisma, { recordInTransaction: async (_tx: unknown, event: { action: string }) => { auditAction = event.action; } });
  const result = await service.revokePermission({
    organizationId: "org-1", userId: "user-1", agentId: "agent-1", resource: "payments", action: "intents:create",
  });
  assert.deepEqual(result, { revoked: true });
  assert.equal(auditAction, "AGENT_PERMISSION_REVOKED");
  assert.ok(deletedWhere);
});

test("permission listing checks organisation ownership before reading grants", async () => {
  let readPermissions = false;
  const service = serviceWith({
    agent: { findFirst: async () => null },
    agentPermission: { findMany: async () => { readPermissions = true; return []; } },
  });
  await assert.rejects(service.listPermissions("org-a", "agent-b"), (error: unknown) => error instanceof NotFoundException);
  assert.equal(readPermissions, false);
});
