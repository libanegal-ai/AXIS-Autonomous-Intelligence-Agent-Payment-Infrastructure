import assert from "node:assert/strict";
import test from "node:test";
import { HttpException, HttpStatus, UnauthorizedException } from "@nestjs/common";
import { AgentCredentialGuard } from "./agent-credential.guard";

const token = "aionx_agent_" + "x".repeat(43);

function context(credential: any) {
  const attempts: Date[] = [];
  const tx: any = {
    $queryRaw: async () => [{ pg_advisory_xact_lock: null }],
    agentCredential: {
      findFirst: async () => credential?.revokedAt === null && credential?.expiresAt > new Date() ? { id: credential.id } : null,
      update: async () => ({}),
    },
    agent: { findFirst: async () => credential?.agent.status === "ACTIVE" ? { id: credential.agentId } : null },
    agentCredentialRateLimitAttempt: {
      deleteMany: async ({ where }: any) => {
        for (let i = attempts.length - 1; i >= 0; i -= 1) if (attempts[i]! < where.createdAt.lt) attempts.splice(i, 1);
        return { count: 0 };
      },
      count: async () => attempts.length,
      create: async () => { attempts.push(new Date()); return {}; },
    },
  };
  const prisma: any = {
    agentCredential: { findUnique: async () => credential },
    $transaction: async (callback: (client: any) => unknown) => callback(tx),
  };
  const request: any = { headers: { authorization: "Bearer " + token } };
  const execution: any = { switchToHttp: () => ({ getRequest: () => request }) };
  return { guard: new AgentCredentialGuard(prisma), execution, request, attempts };
}

test("agent credential guard binds a valid credential to its organization and agent", async () => {
  const f = context({
    id: "credential-1", organizationId: "org-1", agentId: "agent-1",
    expiresAt: new Date(Date.now() + 60_000), revokedAt: null, agent: { status: "ACTIVE" },
  });
  assert.equal(await f.guard.canActivate(f.execution), true);
  assert.deepEqual(f.request.agentCredentialContext, {
    organizationId: "org-1", agentId: "agent-1", credentialId: "credential-1",
  });
  assert.equal(f.attempts.length, 1);
});

test("agent credential guard rejects expired, revoked and inactive credentials", async () => {
  for (const credential of [
    { id: "c", organizationId: "o", agentId: "a", expiresAt: new Date(Date.now() - 1), revokedAt: null, agent: { status: "ACTIVE" } },
    { id: "c", organizationId: "o", agentId: "a", expiresAt: new Date(Date.now() + 60_000), revokedAt: new Date(), agent: { status: "ACTIVE" } },
    { id: "c", organizationId: "o", agentId: "a", expiresAt: new Date(Date.now() + 60_000), revokedAt: null, agent: { status: "PAUSED" } },
  ]) {
    const f = context(credential);
    await assert.rejects(() => f.guard.canActivate(f.execution), (error: unknown) => error instanceof UnauthorizedException);
  }
});

test("agent credential guard rejects a mismatched organization header", async () => {
  const f = context({
    id: "credential-1", organizationId: "org-1", agentId: "agent-1",
    expiresAt: new Date(Date.now() + 60_000), revokedAt: null, agent: { status: "ACTIVE" },
  });
  f.request.headers["x-organization-id"] = "org-2";
  await assert.rejects(
    () => f.guard.canActivate(f.execution),
    (error: unknown) => error instanceof UnauthorizedException,
  );
});

test("agent credential guard rejects user-session tokens and missing bearer headers", async () => {
  const f = context(null);
  f.request.headers.authorization = "Bearer " + "a".repeat(48);
  await assert.rejects(() => f.guard.canActivate(f.execution), (error: unknown) => error instanceof UnauthorizedException);
  delete f.request.headers.authorization;
  await assert.rejects(() => f.guard.canActivate(f.execution), (error: unknown) => error instanceof UnauthorizedException);
});

test("agent credential guard enforces 60 requests per minute", async () => {
  const f = context({
    id: "credential-1", organizationId: "org-1", agentId: "agent-1",
    expiresAt: new Date(Date.now() + 60_000), revokedAt: null, agent: { status: "ACTIVE" },
  });
  for (let i = 0; i < 60; i += 1) await f.guard.canActivate(f.execution);
  await assert.rejects(
    () => f.guard.canActivate(f.execution),
    (error: unknown) => error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS,
  );
  assert.equal(f.attempts.length, 60);
});
