import { strict as assert } from "node:assert";
import { test } from "node:test";
import { UnauthorizedException } from "@nestjs/common";
import { AgentCredentialService } from "./agent-credential.service";
import { AuthRateLimiter } from "./auth-rate-limiter";
import { hashOpaqueSecret } from "./credential-security";

const ORG = "11111111-1111-4111-8111-111111111111";
const AGENT = "22222222-2222-4222-8222-222222222222";
const USER = "33333333-3333-4333-8333-333333333333";
const TOKEN = "aionx_ag_" + "A".repeat(43);

function serviceWith(overrides: Record<string, unknown> = {}) {
  const prisma = {
    agent: { findFirst: async () => ({ id: AGENT }) },
    membership: { findUnique: async () => ({ userId: USER }) },
    user: { findUnique: async () => ({ status: "ACTIVE" }) },
    agentCredential: {
      findUnique: async () => ({
        id: "44444444-4444-4444-8444-444444444444",
        organizationId: ORG, agentId: AGENT, issuedByUserId: USER,
        scopes: ["payment_intents:create"], expiresAt: new Date(Date.now() + 60_000),
        activatedAt: new Date(), revokedAt: null, agent: { status: "ACTIVE" },
      }),
      updateMany: async () => ({ count: 1 }),
    },
    $transaction: async (callback: (tx: unknown) => unknown) => callback({
      agentCredential: { create: async ({ data }: { data: Record<string, unknown> }) => ({
        id: "44444444-4444-4444-8444-444444444444", ...data, activatedAt: null, createdAt: new Date(),
      }) },
    }),
    ...overrides,
  };
  const audit = { recordInTransaction: async () => undefined };
  return new AgentCredentialService(prisma as never, audit as never, new AuthRateLimiter({ $queryRaw: async () => [{ requestCount: 1 }] } as never));
}

test("agent credential issue returns the secret once and persists only its hash", async () => {
  let stored: Record<string, unknown> | undefined;
  const prisma = {
    agent: { findFirst: async () => ({ id: AGENT }) },
    $transaction: async (callback: (tx: unknown) => unknown) => callback({
      agentCredential: { create: async ({ data }: { data: Record<string, unknown> }) => {
        stored = data;
        return { id: "44444444-4444-4444-8444-444444444444", ...data, activatedAt: null, createdAt: new Date() };
      } },
    }),
  };
  const service = new AgentCredentialService(prisma as never, { recordInTransaction: async () => undefined } as never, new AuthRateLimiter({ $queryRaw: async () => [{ requestCount: 1 }] } as never));
  const issued = await service.issue(ORG, USER, { agentId: AGENT, label: "runtime", ttlDays: 30 });
  assert.match(issued.credential, /^aionx_ag_[A-Za-z0-9_-]{43}$/u);
  assert.equal(issued.secretShownOnce, true);
  assert.equal(stored?.tokenHash, hashOpaqueSecret(issued.credential));
  assert.equal("credential" in (stored ?? {}), false);
  assert.deepEqual(stored?.scopes, ["payment_intents:create"]);
  assert.equal(stored?.activatedAt, undefined);
});

test("agent credential authentication rejects unactivated and invalid credentials", async () => {
  const service = serviceWith({
    agentCredential: { findUnique: async () => ({
      id: "44444444-4444-4444-8444-444444444444", organizationId: ORG, agentId: AGENT,
      issuedByUserId: USER, scopes: ["payment_intents:create"],
      expiresAt: new Date(Date.now() + 60_000), activatedAt: null, revokedAt: null,
      agent: { status: "ACTIVE" },
    }) },
  });
  await assert.rejects(() => service.authenticate("not-a-token"), UnauthorizedException);
  await assert.rejects(() => service.authenticate(TOKEN), UnauthorizedException);
});

test("agent credential authentication rejects expired, revoked, paused and over-scoped credentials", async () => {
  for (const record of [
    { activatedAt: new Date(), revokedAt: null, expiresAt: new Date(Date.now() - 1000), scopes: ["payment_intents:create"], agent: { status: "ACTIVE" } },
    { activatedAt: new Date(), revokedAt: new Date(), expiresAt: new Date(Date.now() + 60_000), scopes: ["payment_intents:create"], agent: { status: "ACTIVE" } },
    { activatedAt: new Date(), revokedAt: null, expiresAt: new Date(Date.now() + 60_000), scopes: ["payment_intents:create"], agent: { status: "PAUSED" } },
    { activatedAt: new Date(), revokedAt: null, expiresAt: new Date(Date.now() + 60_000), scopes: ["wallet:sign"], agent: { status: "ACTIVE" } },
  ]) {
    const service = serviceWith({
      agentCredential: { findUnique: async () => ({
        id: "44444444-4444-4444-8444-444444444444", organizationId: ORG, agentId: AGENT,
        issuedByUserId: USER, ...record,
      }) },
    });
    await assert.rejects(() => service.authenticate(TOKEN), UnauthorizedException);
  }
});
