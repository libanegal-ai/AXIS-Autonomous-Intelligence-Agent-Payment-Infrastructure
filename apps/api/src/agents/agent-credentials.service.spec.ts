import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException } from "@nestjs/common";
import { AgentCredentialsService } from "./agent-credentials.service";

function fixture(agentActive = true) {
  const writes: any[] = [];
  const events: any[] = [];
  const tx: any = {
    agent: { findFirst: async () => agentActive ? { id: "11111111-1111-4111-8111-111111111111" } : null },
    agentCredential: {
      create: async (args: any) => {
        writes.push(args);
        return { id: "cred-1", name: args.data.name, agentId: args.data.agentId, expiresAt: args.data.expiresAt, createdAt: new Date() };
      },
    },
  };
  const prisma: any = {
    $transaction: async (callback: (client: any) => unknown) => callback(tx),
  };
  const audit: any = { recordInTransaction: async (_tx: unknown, event: unknown) => { events.push(event); } };
  return { service: new AgentCredentialsService(prisma as never, audit as never), writes, events };
}

test("credential issuance returns a one-time token but persists only its hash", async () => {
  const f = fixture();
  const result = await f.service.issue("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", {
    name: "Procurement runtime", expiresInDays: 30,
  });
  assert.match(result.token, /^aionx_agent_[A-Za-z0-9_-]{40,160}$/u);
  assert.notEqual(f.writes[0].data.tokenHash, result.token);
  assert.equal(f.writes[0].data.tokenHash.length, 64);
  assert.equal(result.credential.name, "Procurement runtime");
  assert.equal(f.events[0].action, "AGENT_CREDENTIAL_ISSUED");
  assert.deepEqual(f.events[0].metadata.scopes, ["payment_intent:create"]);
});

test("credential issuance rejects inactive agents and expiry outside 1-90 days", async () => {
  const inactive = fixture(false);
  await assert.rejects(
    () => inactive.service.issue("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", { name: "Runtime", expiresInDays: 30 }),
    (error: unknown) => error instanceof ConflictException,
  );
  const active = fixture();
  for (const days of [0, 91, 1.5, "30"]) {
    await assert.rejects(
      () => active.service.issue("org-1", "admin-1", "11111111-1111-4111-8111-111111111111", { name: "Runtime", expiresInDays: days }),
      (error: unknown) => error instanceof ConflictException,
    );
  }
});
