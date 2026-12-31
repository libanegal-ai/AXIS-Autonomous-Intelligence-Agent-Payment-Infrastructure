import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { Keypair } from "@stellar/stellar-sdk";
import { AuditService } from "../identity/audit.service";
import { FinancialPolicyService } from "../financial-policy/financial-policy.service";
import { TestnetPaymentReconciliationService } from "../financial-policy/testnet-payment-reconciliation.service";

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
      () => service.requestAuthorization(organization.id, requester.id, {
        ...input,
        idempotencyKey: "integration-limit:" + suffix,
        amount: "11",
      }),
      /POLICY_LIMIT_EXCEEDED/u,
      "the per-transaction limit must be enforced before approval",
    );

    await assert.rejects(
      () => service.requestAuthorization(organization.id, requester.id, {
        ...input,
        idempotencyKey: "integration-network:" + suffix,
        network: "stellar-mainnet",
      }),
      /NETWORK_NOT_ALLOWLISTED/u,
      "a network outside the explicit policy allowlist must be rejected",
    );

    await assert.rejects(
      () => service.requestAuthorization(organization.id, requester.id, {
        ...input,
        idempotencyKey: "integration-recipient:" + suffix,
        recipient: Keypair.random().publicKey(),
      }),
      /RECIPIENT_NOT_ALLOWLISTED/u,
      "a recipient outside the explicit policy allowlist must be rejected",
    );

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

    // Exercise the real PostgreSQL reconciliation write while stubbing only the external Horizon boundary.
    const transactionHash = "a".repeat(64);
    const reconciliation = new TestnetPaymentReconciliationService(prisma as never, audit);
    (reconciliation as any).horizon = {
      transactions: () => ({
        transaction: () => ({
          call: async () => ({
            hash: transactionHash,
            successful: true,
            ledger_attr: 6_470_858,
            source_account: sourceAddress,
            memo_type: "none",
          }),
        }),
      }),
      operations: () => ({
        forTransaction: () => ({
          limit: () => ({
            call: async () => ({
              records: [{
                type: "payment",
                from: sourceAddress,
                to: recipient,
                amount: "2.0000000",
                asset_type: "native",
              }],
            }),
          }),
        }),
      }),
    };
    const executed = await reconciliation.verify(organization.id, approver.id, intent.id, transactionHash);
    assert.equal(executed?.status, "EXECUTED");
    assert.equal(executed?.stellarTransactionHash, transactionHash);
    assert.equal(executed?.stellarLedger, 6_470_858);

    const duplicateVerification = await reconciliation.verify(organization.id, approver.id, intent.id, transactionHash);
    assert.equal(duplicateVerification?.status, "EXECUTED", "reconciling the same transaction must be idempotent");

    const verification = await audit.verify(organization.id);
    assert.equal(verification.verified, true);
    assert.equal(verification.complete, true);
    assert.equal(verification.checked, 3);

    // Business-state changes must roll back if their append-only audit event cannot be persisted.
    const failingAudit = {
      recordInTransaction: async () => {
        throw new Error("simulated audit persistence failure");
      },
    };
    const failingService = new FinancialPolicyService(prisma as never, failingAudit as never);

    await assert.rejects(
      () => failingService.requestAuthorization(organization.id, requester.id, {
        ...input,
        idempotencyKey: "audit-failure-create:" + suffix,
        amount: "3",
      }),
      /simulated audit persistence failure/u,
    );
    const rolledBackIntent = await prisma.paymentAuthorizationRequest.findUnique({
      where: { organizationId_idempotencyKey: { organizationId: organization.id, idempotencyKey: "audit-failure-create:" + suffix } },
    });
    assert.equal(rolledBackIntent, null, "payment intent creation must roll back if its audit event cannot be written");

    const pendingIntent = await service.requestAuthorization(organization.id, requester.id, {
      ...input,
      idempotencyKey: "audit-failure-reconciliation:" + suffix,
      amount: "4",
    });
    assert.equal(pendingIntent.status, "PENDING_APPROVAL");

    await assert.rejects(
      () => failingService.decide(organization.id, approver.id, pendingIntent.id, "APPROVE", "must roll back"),
      /simulated audit persistence failure/u,
    );
    const rolledBackApproval = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: pendingIntent.id } });
    assert.equal(rolledBackApproval.status, "PENDING_APPROVAL");
    assert.equal(rolledBackApproval.approvedByUserId, null, "approval must roll back if its audit event cannot be written");

    const approval = await service.decide(organization.id, approver.id, pendingIntent.id, "APPROVE", "Approval for rollback test");
    assert.equal(approval.status, "AUTHORIZED");

    const failingReconciliation = new TestnetPaymentReconciliationService(prisma as never, failingAudit as never);
    const rollbackHash = "b".repeat(64);
    (failingReconciliation as any).horizon = {
      transactions: () => ({
        transaction: () => ({
          call: async () => ({
            hash: rollbackHash,
            successful: true,
            ledger_attr: 6_470_859,
            source_account: sourceAddress,
            memo_type: "none",
          }),
        }),
      }),
      operations: () => ({
        forTransaction: () => ({
          limit: () => ({
            call: async () => ({
              records: [{
                type: "payment",
                from: sourceAddress,
                to: recipient,
                amount: "4.0000000",
                asset_type: "native",
              }],
            }),
          }),
        }),
      }),
    };
    await assert.rejects(
      () => failingReconciliation.verify(organization.id, approver.id, pendingIntent.id, rollbackHash),
      /Transaction hash is already used or reconciliation failed\./u,
    );
    const rolledBackReconciliation = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: pendingIntent.id } });
    assert.equal(rolledBackReconciliation.status, "AUTHORIZED");
    assert.equal(rolledBackReconciliation.stellarTransactionHash, null,
      "EXECUTED state and transaction hash must roll back if reconciliation audit cannot be written");

    const finalAuditVerification = await audit.verify(organization.id);
    assert.equal(finalAuditVerification.verified, true);
    assert.equal(finalAuditVerification.complete, true);
    assert.equal(finalAuditVerification.checked, 5);
  } finally {
    await prisma.$disconnect();
  }
});
