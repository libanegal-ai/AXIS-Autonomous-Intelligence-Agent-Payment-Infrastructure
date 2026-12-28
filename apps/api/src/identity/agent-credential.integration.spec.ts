import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import { AgentCredentialService } from "./agent-credential.service";
import { PaymentEngineService } from "../payments/payment-engine.service";

const prisma = new PrismaService();
const audit = new AuditService(prisma);
const credentials = new AgentCredentialService(prisma, audit);
const payments = new PaymentEngineService(prisma, audit);
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const recipient = "G" + "A".repeat(55);
let organizationId = "";
let userId = "";
let approverUserId = "";
let agentId = "";

before(async () => {
  await prisma.$connect();
  const organization = await prisma.organization.create({
    data: { name: "Agent Credential Integration Test", slug: `agent-credential-${suffix}` },
  });
  organizationId = organization.id;
  const user = await prisma.user.create({
    data: { email: `agent-credential-${suffix}@example.invalid`, passwordHash: "test-only-not-a-real-credential", status: "ACTIVE" },
  });
  userId = user.id;
  await prisma.membership.create({ data: { organizationId, userId, role: "OWNER" } });
  const approver = await prisma.user.create({
    data: { email: `agent-credential-approver-${suffix}@example.invalid`, passwordHash: "test-only-not-a-real-credential", status: "ACTIVE" },
  });
  approverUserId = approver.id;
  await prisma.membership.create({ data: { organizationId, userId: approverUserId, role: "OWNER" } });
  const agent = await prisma.agent.create({
    data: { organizationId, createdById: userId, name: "Machine Agent", status: "ACTIVE" },
  });
  agentId = agent.id;
});

after(async () => {
  await prisma.$disconnect();
});

test("issues one-time agent bearer token, authenticates its own agent and never stores raw token", async () => {
  const issued = await credentials.issue({ organizationId, agentId, userId, label: "runtime", expiresInDays: 7 });
  assert.match(issued.token, /^aionx_agent_[A-Za-z0-9_-]{43}$/u);
  const stored = await prisma.agentCredential.findUniqueOrThrow({ where: { id: issued.id } });
  assert.notEqual(stored.tokenHash, issued.token);
  assert.equal(stored.tokenHash.length, 64);
  const principal = await credentials.authenticate(issued.token);
  assert.equal(principal.organizationId, organizationId);
  assert.equal(principal.agentId, agentId);
  assert.equal(principal.credentialId, issued.id);
  const listed = await credentials.list(organizationId, agentId);
  assert.equal("tokenHash" in listed[0]!, false);
  assert.equal("token" in listed[0]!, false);

  await payments.savePolicy({ organizationId, userId, role: "OWNER" }, agentId, {
    enabled: true, maxPerTransaction: "5", dailyLimit: "10", approvalThreshold: "5",
    allowedAssets: ["native"], allowedRecipients: [recipient],
  });
  const intent = await payments.createIntent(
    { organizationId, agentId, credentialId: issued.id },
    { agentId, amount: "1.25", assetId: "native", recipient },
    "agent-runtime-integration-001",
  );
  assert.equal(intent.createdByUserId, null);
  assert.equal(intent.createdByAgentId, agentId);
  const event = await prisma.auditEvent.findFirst({
    where: { organizationId, resourceType: "PaymentIntent", resourceId: intent.id, action: "PAYMENT_INTENT_CREATED" },
  });
  assert.equal(event?.actorAgentId, agentId);
  assert.equal(event?.actorUserId, null);

  await payments.savePolicy({ organizationId, userId, role: "OWNER" }, agentId, {
    enabled: true, maxPerTransaction: "5", dailyLimit: "10", approvalThreshold: "1",
    allowedAssets: ["native"], allowedRecipients: [recipient],
  });
  const approvalIntent = await payments.createIntent(
    { organizationId, agentId, credentialId: issued.id },
    { agentId, amount: "2", assetId: "native", recipient },
    "agent-runtime-approval-distinct-issuer",
  );
  assert.equal(approvalIntent.status, "PENDING_HUMAN_APPROVAL");
  await assert.rejects(
    payments.decideIntent({ organizationId, userId, role: "OWNER" }, approvalIntent.id, "APPROVE"),
    /human who issued the agent credential cannot approve/u,
  );
  const approved = await payments.decideIntent(
    { organizationId, userId: approverUserId, role: "OWNER" },
    approvalIntent.id,
    "APPROVE",
  );
  assert.equal(approved.status, "OWNER_APPROVED");
  assert.equal(approved.approvedByUserId, approverUserId);

  const legacyIntent = await payments.createIntent(
    { organizationId, agentId, credentialId: issued.id },
    { agentId, amount: "2", assetId: "native", recipient },
    "agent-runtime-legacy-provenance-fail-closed",
  );
  await prisma.paymentIntent.update({
    where: { id: legacyIntent.id },
    data: { createdByCredentialId: null },
  });
  await assert.rejects(
    payments.decideIntent(
      { organizationId, userId: approverUserId, role: "OWNER" },
      legacyIntent.id,
      "APPROVE",
    ),
    /lacks credential issuer provenance/u,
  );

  await credentials.revoke({ organizationId, agentId, credentialId: issued.id, userId });
  await assert.rejects(credentials.authenticate(issued.token), /Agent authentication required/);
});

test("rejects credentials for paused or revoked agents and expired credentials", async () => {
  const issued = await credentials.issue({ organizationId, agentId, userId, label: "expiry-check", expiresInDays: 1 });
  await prisma.agentCredential.update({ where: { id: issued.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await assert.rejects(credentials.authenticate(issued.token), /Agent authentication required/);
  const paused = await prisma.agent.create({
    data: { organizationId, createdById: userId, name: "Paused Agent", status: "PAUSED" },
  });
  const pausedCredential = await credentials.issue({
    organizationId, agentId: paused.id, userId, label: "paused-agent",
  });
  await assert.rejects(credentials.authenticate(pausedCredential.token), /Agent authentication required/);
});
