import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { AgentsService } from "./agents.service";

function fixture(options: { status?: string | null } = {}) {
  const events: any[] = [];
  const writes: { created?: any; updated?: any } = {};
  const existing = options.status === null ? null : { id: "agent-1", status: options.status ?? "PAUSED" };
  const tx: any = {
    agentCredential: { updateMany: async () => ({ count: 2 }) },
    agent: {
      findFirst: async () => existing,
      create: async (args: any) => {
        writes.created = args;
        return { id: "agent-new", ...args.data };
      },
      update: async (args: any) => { writes.updated = args; return { id: args.where.id, status: args.data.status }; },
    },
  };
  const prisma: any = {
    agent: { findMany: async () => [] },
    $transaction: async (callback: (client: any) => unknown) => callback(tx),
  };
  const audit: any = { recordInTransaction: async (_tx: unknown, event: unknown) => { events.push(event); } };
  return { service: new AgentsService(prisma as never, audit as never), events, writes };
}

test("agents are created PAUSED by default, tenant-scoped and audited", async () => {
  const f = fixture();
  const agent = await f.service.create("org-1", "admin-1", { name: "Procurement Agent" });
  assert.equal(agent.status, "PAUSED");
  assert.equal(f.writes.created.data.organizationId, "org-1");
  assert.equal(f.writes.created.data.createdById, "admin-1");
  assert.equal(f.events[0].action, "AGENT_CREATED");
});

test("agent creation validates name and status", async () => {
  const f = fixture();
  await assert.rejects(() => f.service.create("org-1", "admin-1", { name: "x" }), (error: unknown) => error instanceof ConflictException);
  await assert.rejects(() => f.service.create("org-1", "admin-1", { name: "Valid name", status: "REVOKED" }),
    (error: unknown) => error instanceof ConflictException);
  await assert.rejects(
    () => f.service.create("org-1", "admin-1", { name: "Valid name", status: "ACTIVE" }),
    /must be created PAUSED/u,
  );
});

test("agent status changes are audited and REVOKED is terminal", async () => {
  const f = fixture({ status: "PAUSED" });
  const updated = await f.service.setStatus("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", "ACTIVE");
  assert.equal(updated.status, "ACTIVE");
  assert.equal(f.events[0].action, "AGENT_STATUS_CHANGED");
  assert.deepEqual(f.events[0].metadata, { previousStatus: "PAUSED", status: "ACTIVE", revokedCredentials: 0 });

  const revoked = fixture({ status: "REVOKED" });
  await assert.rejects(() => revoked.service.setStatus("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", "ACTIVE"),
    /REVOKED agent cannot be reactivated/u);
  assert.equal(revoked.writes.updated, undefined);

  const paused = fixture({ status: "ACTIVE" });
  await paused.service.setStatus("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", "PAUSED");
  assert.deepEqual(paused.events[0].metadata, { previousStatus: "ACTIVE", status: "PAUSED", revokedCredentials: 2 });
});

test("agent status changes validate the id, the status and organization membership", async () => {
  const f = fixture();
  await assert.rejects(() => f.service.setStatus("org-1", "admin-1", "not-a-uuid", "ACTIVE"), /Invalid agent ID/u);
  await assert.rejects(() => f.service.setStatus("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", "BANNED"),
    /ACTIVE, PAUSED or REVOKED/u);
  const missing = fixture({ status: null });
  await assert.rejects(() => missing.service.setStatus("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", "ACTIVE"),
    (error: unknown) => error instanceof NotFoundException);
});
