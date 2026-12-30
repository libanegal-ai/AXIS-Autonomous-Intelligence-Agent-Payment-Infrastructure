import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { Keypair } from "@stellar/stellar-sdk";
import { AuditService } from "../identity/audit.service";
import { FinancialPolicyService } from "../financial-policy/financial-policy.service";

test("PostgreSQL persists governed payment intent, distinct approval, idempotency and audit chain", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({
      data: { name: "AION X integration " + suffix, slug: "aion-x-it-" + suffix },
    });
    const requester = await prisma.user.create({
      data: { email: "requester-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only" },
    });
    const approver = await prisma.user.create({
      data: { email: "approver-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only" },
    });
    const agent = await prisma.agent.create({
      data: { organizationId: organization.id, createdById: requester.id, name: "Integration agent", status: "ACTIVE" },
    });
    const recipient = Keypair.random().publicKey();
    const sourceAddress = Keypair.random().publicKey();
    const policy = await prisma.agentSpendingPolicy.create({
      data: {
        organizationId: organization.id,
        agentId: agent.id,
        scopeKey: "AGENT:" + agent.id,
        assetCode: "XLM",
        perTransactionLimit: "10",
        dailyLimit: "100",
        monthlyLimit: "1000",
        approvalThreshold: "0",
        allowedRecipients: [recipient],
        allowedNetworks: ["stellar-testnet"],
      },
    });
    const audit = new AuditService(prisma as never);
    const service = new FinancialPolicyService(prisma as never, audit);
    const input = {
      agentId: agent.id,
      idempotencyKey: "integration:" + suffix,
      amount: "2",
      assetCode: "XLM",
      network: "stellar-testnet",
      recipient,
      sourceAddress,
    };

    const intent = await service.requestAuthorization(organization.id, requester.id, input);
    assert.equal(intent.status, "PENDING_APPROVAL");
    const persisted = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({
      where: { organizationId_idempotencyKey: { organizationId: organization.id, idempotencyKey: input.idempotencyKey } },
    });
    assert.equal(persisted.id, intent.id);
    assert.equal(persisted.amount.toFixed(), "2");

    const repeated = await service.requestAuthorization(organization.id, requester.id, input);
    assert.equal(repeated.id, intent.id, "retries with the same key must return the persisted intent");

    await assert.rejects(
      () => service.decide(organization.id, requester.id, intent.id, "APPROVE"),
      /Requester cannot approve their own payment/u,
    );

    const decision = await service.decide(organization.id, approver.id, intent.id, "APPROVE", "Independent integration approval");
    assert.equal(decision.status, "AUTHORIZED");
    const approved = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: intent.id } });
    assert.equal(approved.status, "AUTHORIZED");
    assert.equal(approved.approvedByUserId, approver.id);
    assert.equal(approved.decision, "APPROVE");

    const agentCredential = await prisma.agentCredential.create({
      data: {
        organizationId: organization.id, agentId: agent.id, createdByUserId: requester.id,
        name: "PostgreSQL agent integration", tokenHash: "b".repeat(64),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const agentIntentInput = { ...input, idempotencyKey: "agent-integration:" + suffix };
    const agentIntent = await service.requestAuthorizationAsAgent(
      organization.id, agent.id, agentCredential.id, {
        idempotencyKey: agentIntentInput.idempotencyKey,
        amount: agentIntentInput.amount, assetCode: agentIntentInput.assetCode,
        network: agentIntentInput.network, recipient: agentIntentInput.recipient,
        sourceAddress: agentIntentInput.sourceAddress,
      },
    );
    assert.equal(agentIntent.status, "PENDING_APPROVAL");
    const agentPersisted = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: agentIntent.id } });
    assert.equal(agentPersisted.requestedByUserId, null);
    assert.equal(agentPersisted.requestedByAgentId, agent.id);
    assert.equal(agentPersisted.requestedByCredentialId, agentCredential.id);
    assert.equal(agentPersisted.approvedByUserId, null);

    await assert.rejects(
      () => service.decide(organization.id, requester.id, agentIntent.id, "APPROVE", "Credential issuer must not self-approve"),
      /credential cannot approve its payment intent/u,
    );

    const agentApproval = await service.decide(
      organization.id, approver.id, agentIntent.id, "APPROVE", "Human approval of agent-originated intent",
    );
    assert.equal(agentApproval.status, "AUTHORIZED");
    const agentApproved = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: agentIntent.id } });
    assert.equal(agentApproved.approvedByUserId, approver.id);
    assert.equal(agentApproved.requestedByAgentId, agent.id);

    // Exercise the database compare-and-set reservation under real concurrent PostgreSQL writes.
    const claimA = "a".repeat(64);
    const claimB = "b".repeat(64);
    const claims = await Promise.all([
      prisma.paymentAuthorizationRequest.updateMany({
        where: { id: intent.id, organizationId: organization.id, status: "AUTHORIZED", stellarTransactionHash: null, expiresAt: { gt: new Date() } },
        data: { status: "EXECUTING", stellarTransactionHash: claimA },
      }),
      prisma.paymentAuthorizationRequest.updateMany({
        where: { id: intent.id, organizationId: organization.id, status: "AUTHORIZED", stellarTransactionHash: null, expiresAt: { gt: new Date() } },
        data: { status: "EXECUTING", stellarTransactionHash: claimB },
      }),
    ]);
    assert.equal(claims.reduce((total, result) => total + result.count, 0), 1,
      "exactly one concurrent transaction may reserve an authorization");
    const reserved = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: intent.id } });
    assert.equal(reserved.status, "EXECUTING");
    assert.ok(reserved.stellarTransactionHash === claimA || reserved.stellarTransactionHash === claimB);

    const verification = await audit.verify(organization.id);
    assert.equal(verification.verified, true);
    assert.equal(verification.complete, true);
    assert.equal(verification.checked, 4);
  } finally {
    await prisma.$disconnect();
  }
});
