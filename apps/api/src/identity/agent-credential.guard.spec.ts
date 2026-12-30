import assert from "node:assert/strict";
import test from "node:test";
import { UnauthorizedException } from "@nestjs/common";
import { AgentCredentialGuard } from "./agent-credential.guard";
import { hashOpaqueSecret } from "./credential-security";

const token = "aionx_agent_" + "x".repeat(43);

function context(credential: any) {
  const prisma: any = { agentCredential: { findUnique: async () => credential } };
  const request: any = { headers: { authorization: "Bearer " + token } };
  const execution: any = { switchToHttp: () => ({ getRequest: () => request }) };
  return { guard: new AgentCredentialGuard(prisma), execution, request };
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
  assert.equal(hashOpaqueSecret(token).length, 64);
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

test("agent credential guard rejects user-session tokens and missing bearer headers", async () => {
  const f = context(null);
  f.request.headers.authorization = "Bearer " + "a".repeat(48);
  await assert.rejects(() => f.guard.canActivate(f.execution), (error: unknown) => error instanceof UnauthorizedException);
  delete f.request.headers.authorization;
  await assert.rejects(() => f.guard.canActivate(f.execution), (error: unknown) => error instanceof UnauthorizedException);
});
