import assert from "node:assert/strict";
import test from "node:test";
import { ForbiddenException, HttpException, UnauthorizedException } from "@nestjs/common";
import { Keypair } from "@stellar/stellar-sdk";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { AgentCredentialsService } from "./agent-credentials.service";
import { AgentsService } from "../agents/agents.service";
import { PaymentsService } from "./payments.service";

test("agent credentials are scoped, rate-limited, revocable and cannot approve payments", async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for agent credential integration tests.");
  const prisma = new PrismaService();
  await prisma.$connect();
  const audit = new AuditService(prisma);
  const credentials = new AgentCredentialsService(prisma, audit);
  const agents = new AgentsService(prisma, audit);
  const payments = new PaymentsService(prisma, audit);
  const suffix = randomUUID();
  const organization = await prisma.organization.create({
    data: { name: "AION X agent credential integration", slug: "aionx-agent-" + suffix },
  });
  const sponsor = await prisma.user.create({
    data: { email: "agent-sponsor-" + suffix + "@example.invalid", passwordHash: "test-only", status: "ACTIVE" },
  });
  const approver = await prisma.user.create({
    data: { email: "agent-approver-" + suffix + "@example.invalid", passwordHash: "test-only", status: "ACTIVE" },
  });
  await prisma.membership.createMany({ data: [
    { organizationId: organization.id, userId: sponsor.id, role: "ADMIN" },
    { organizationId: organization.id, userId: approver.id, role: "OPERATOR" },
  ] });
  const agent = await prisma.agent.create({
    data: { organizationId: organization.id, createdById: sponsor.id, name: "Test procurement agent", status: "ACTIVE" },
  });
  const destination = Keypair.random().publicKey();
  try {
    const managed = await agents.create({
      organizationId: organization.id, userId: sponsor.id,
      name: "Lifecycle integration agent", description: "Exercises agent lifecycle endpoints.",
    });
    assert.equal(managed.status, "PAUSED");
    assert.equal((await agents.list(organization.id)).some((item) => item.id === managed.id), true);
    const activated = await agents.setStatus({
      organizationId: organization.id, userId: sponsor.id, agentId: managed.id, status: "ACTIVE",
    });
    assert.equal(activated.status, "ACTIVE");
    const paused = await agents.setStatus({
      organizationId: organization.id, userId: sponsor.id, agentId: managed.id, status: "PAUSED",
    });
    assert.equal(paused.status, "PAUSED");
    await agents.setStatus({
      organizationId: organization.id, userId: sponsor.id, agentId: managed.id, status: "REVOKED",
    });
    await assert.rejects(agents.setStatus({
      organizationId: organization.id, userId: sponsor.id, agentId: managed.id, status: "ACTIVE",
    }));

    await agents.grantPermission({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      resource: "payments", action: "intents:create",
    });
    assert.equal((await agents.listPermissions(organization.id, agent.id)).some(
      (permission) => permission.resource === "payments" && permission.action === "intents:create",
    ), true);

    await payments.upsertPolicy({
      organizationId: organization.id, userId: sponsor.id, assetCode: "XLM",
      maxPerTransaction: "2", maxDailyTotal: "5", approvalCount: 1, enabled: true,
    });
    const issued = await credentials.issue({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      label: "integration test", expiresInDays: 1,
    });
    assert.match(issued.token, /^aiox_agent_[A-Za-z0-9_-]{40,200}$/u);
    assert.equal(issued.credential.scopes.includes("payments:intents:create"), true);
    const identity = await credentials.authenticate(issued.token, organization.id);
    assert.equal(identity.agentId, agent.id);
    await assert.rejects(credentials.authenticate(issued.token, randomUUID()), UnauthorizedException);

    const intent = await payments.createIntent({
      organizationId: identity.organizationId, userId: identity.sponsorUserId,
      agentId: identity.agentId, assetCode: "XLM", amount: "1",
      destination, idempotencyKey: "agent-payment-" + suffix,
    });
    assert.equal(intent.agentId, agent.id);
    assert.equal(intent.requestedByUserId, sponsor.id);
    await assert.rejects(
      payments.approve({ organizationId: organization.id, userId: sponsor.id, intentId: intent.id, decision: "APPROVE" }),
      ForbiddenException,
    );
    const approved = await payments.approve({
      organizationId: organization.id, userId: approver.id, intentId: intent.id, decision: "APPROVE",
    });
    assert.equal(approved.status, "APPROVED");

    const second = await credentials.issue({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      label: "rate-limit test", expiresInDays: 1,
    });
    for (let i = 0; i < 60; i += 1) await credentials.authenticate(second.token, organization.id);
    await assert.rejects(credentials.authenticate(second.token, organization.id), (error: unknown) =>
      error instanceof HttpException && error.getStatus() === 429);

    const expired = await credentials.issue({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      label: "expiry test", expiresInDays: 1,
    });
    await prisma.agentCredential.update({
      where: { id: expired.credential.id }, data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await assert.rejects(credentials.authenticate(expired.token, organization.id), UnauthorizedException);

    await prisma.agent.update({ where: { id: agent.id }, data: { status: "PAUSED" } });
    await assert.rejects(credentials.authenticate(second.token, organization.id), UnauthorizedException);
    await assert.rejects(credentials.issue({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      label: "paused agent test", expiresInDays: 1,
    }), ForbiddenException);
    await prisma.agent.update({ where: { id: agent.id }, data: { status: "ACTIVE" } });

    await credentials.revoke({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      credentialId: issued.credential.id,
    });
    await assert.rejects(credentials.authenticate(issued.token, organization.id), UnauthorizedException);

    const membershipBound = await credentials.issue({
      organizationId: organization.id, userId: sponsor.id, agentId: agent.id,
      label: "sponsor membership test", expiresInDays: 1,
    });
    await prisma.membership.delete({
      where: { organizationId_userId: { organizationId: organization.id, userId: sponsor.id } },
    });
    await assert.rejects(credentials.authenticate(membershipBound.token, organization.id), UnauthorizedException);

    const auditCheck = await audit.verify(organization.id);
    assert.equal(auditCheck.verified, true);
  } finally {
    // This suite runs only against a disposable CI PostgreSQL database.
    await prisma.$disconnect();
  }
});
