import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { PaymentEngineService } from "./payment-engine.service";
import { Account, Asset, Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";

const prisma = new PrismaService();
const audit = new AuditService(prisma);
const engine = new PaymentEngineService(prisma, audit);
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const context = { organizationId: "", userId: "", role: "OWNER" as const };
const recipient = "G" + "A".repeat(55);
let organizationId = "";
let userId = "";
let approverUserId = "";
let activeAgentId = "";

before(async () => {
  await prisma.$connect();
  const organization = await prisma.organization.create({
    data: { name: "Payment Engine Integration Test", slug: `payment-engine-${suffix}` },
  });
  organizationId = organization.id;
  const user = await prisma.user.create({
    data: { email: `payment-engine-${suffix}@example.invalid`, passwordHash: "test-only-not-a-real-credential", status: "ACTIVE" },
  });
  userId = user.id;
  await prisma.membership.create({
    data: { organizationId, userId, role: "OWNER" },
  });
  const approver = await prisma.user.create({
    data: { email: `payment-approver-${suffix}@example.invalid`, passwordHash: "test-only-not-a-real-credential", status: "ACTIVE" },
  });
  approverUserId = approver.id;
  await prisma.membership.create({
    data: { organizationId, userId: approverUserId, role: "OWNER" },
  });
  const agent = await prisma.agent.create({
    data: { organizationId, createdById: userId, name: "Integration Test Agent", status: "ACTIVE" },
  });
  activeAgentId = agent.id;
  context.organizationId = organizationId;
  context.userId = userId;
});

after(async () => {
  // The test database is ephemeral; audit records are append-only by design.
  await prisma.$disconnect();
});

test("persists policy and creates an idempotent intent requiring owner signature", async () => {
  await engine.savePolicy(context, activeAgentId, {
    enabled: true,
    maxPerTransaction: "25",
    dailyLimit: "100",
    approvalThreshold: "10",
    allowedAssets: ["native"],
    allowedRecipients: [recipient],
  });
  const first = await engine.createIntent(context, {
    agentId: activeAgentId, amount: "2.5", assetId: "native", recipient,
  }, "integration-intent-001");
  const repeated = await engine.createIntent(context, {
    agentId: activeAgentId, amount: "2.5", assetId: "native", recipient,
  }, "integration-intent-001");
  assert.equal(first.id, repeated.id);
  assert.equal(first.status, "READY_FOR_OWNER_SIGNATURE");
  const auditEvents = await prisma.auditEvent.findMany({
    where: { organizationId, resourceType: "PaymentIntent", resourceId: first.id, action: "PAYMENT_INTENT_CREATED" },
  });
  assert.equal(auditEvents.length, 1, "the committed payment intent has exactly one atomic audit event");
  const auditVerification = await audit.verify(organizationId);
  assert.equal(auditVerification.verified, true, `audit chain should verify: ${auditVerification.reason}`);
});

test("threshold crossing requires human approval and owner decision is persisted", async () => {
  const intent = await engine.createIntent(context, {
    agentId: activeAgentId, amount: "10", assetId: "native", recipient,
  }, "integration-intent-002");
  assert.equal(intent.status, "PENDING_HUMAN_APPROVAL");
  await assert.rejects(
    engine.decideIntent(context, intent.id, "APPROVE"),
    /requester cannot approve their own payment intent/,
  );
  const approved = await engine.decideIntent(
    { ...context, userId: approverUserId },
    intent.id,
    "APPROVE",
  );
  assert.equal(approved.status, "OWNER_APPROVED");
  assert.equal(approved.approvedByUserId, approverUserId);
});

test("policy denies a recipient outside the allowlist", async () => {
  await assert.rejects(
    engine.createIntent(context, {
      agentId: activeAgentId, amount: "1", assetId: "native", recipient: "G" + "B".repeat(55),
    }, "integration-intent-003"),
    /Payment denied by policy/,
  );
});

test("daily spend reservations prevent the next intent exceeding the daily cap", async () => {
  await assert.rejects(
    engine.createIntent(context, {
      agentId: activeAgentId, amount: "90", assetId: "native", recipient,
    }, "integration-intent-004"),
    /Payment denied by policy/,
  );
});

test("owner can cancel an intent before network submission", async () => {
  const intent = await engine.createIntent(context, {
    agentId: activeAgentId, amount: "3", assetId: "native", recipient,
  }, "integration-intent-005");
  const cancelled = await engine.cancelIntent(context, intent.id);
  assert.equal(cancelled.status, "CANCELLED");
});

test("reserves the exact verified wallet-signed transaction hash before broadcast", async () => {
  const source = Keypair.random();
  const destination = Keypair.random();
  await engine.savePolicy(context, activeAgentId, {
    enabled: true,
    maxPerTransaction: "25",
    dailyLimit: "100",
    approvalThreshold: "10",
    allowedAssets: ["native"],
    allowedRecipients: [destination.publicKey()],
  });
  const intent = await engine.createIntent(context, {
    agentId: activeAgentId,
    amount: "2.5",
    assetId: "native",
    recipient: destination.publicKey(),
  }, "integration-signature-reservation-001");

  await prisma.connectedWallet.create({
    data: {
      organizationId,
      userId,
      network: "stellar-testnet",
      publicAddress: source.publicKey(),
      status: "VERIFIED",
      verifiedAt: new Date(),
    },
  });

  const transaction = new TransactionBuilder(new Account(source.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination: destination.publicKey(),
      asset: Asset.native(),
      amount: "2.5",
    }))
    .setTimeout(180)
    .build();
  transaction.sign(source);

  const reserved = await engine.reserveSignedTransaction(context, intent.id, transaction.toXdr());
  assert.equal(reserved.status, "SIGNED");
  assert.equal(reserved.transactionHash, Buffer.from(transaction.hash()).toString("hex"));

  assert.equal(reserved.signedByUserId, userId);
  assert.equal(reserved.signedByWalletAddress, source.publicKey());
  assert.equal(reserved.submittedAt, null);

  const repeated = await engine.reserveSignedTransaction(context, intent.id, transaction.toXdr());
  assert.equal(repeated.id, intent.id);
  assert.equal(repeated.transactionHash, reserved.transactionHash);

  const fakeHorizon = {
    getTransaction: async (hash: string) => ({
      hash,
      source_account: source.publicKey(),
      successful: true,
      ledger: 6476000,
      memo_type: "none",
      memo: null,
    }),
    getOperations: async () => ({
      records: [{
        type: "payment",
        from: source.publicKey(),
        to: destination.publicKey(),
        amount: "2.5",
        asset_type: "native",
      }],
    }),
  };
  const reconciliationEngine = new PaymentEngineService(
    prisma,
    audit,
    fakeHorizon as unknown as import("./stellar-horizon.service").StellarHorizonService,
  );
  const reconciled = await reconciliationEngine.reconcileIntent(context, intent.id);
  assert.equal(reconciled.status, "CONFIRMED");
  assert.ok(reconciled.submittedAt);
  assert.ok(reconciled.confirmedAt);

  const expiringIntent = await engine.createIntent(context, {
    agentId: activeAgentId,
    amount: "1.25",
    assetId: "native",
    recipient: destination.publicKey(),
  }, "integration-signature-expiry-001");
  const expiringTransaction = new TransactionBuilder(new Account(source.publicKey(), "2"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination: destination.publicKey(),
      asset: Asset.native(),
      amount: "1.25",
    }))
    .setTimeout(180)
    .build();
  expiringTransaction.sign(source);
  await engine.reserveSignedTransaction(context, expiringIntent.id, expiringTransaction.toXdr());
  await prisma.paymentIntent.update({
    where: { id: expiringIntent.id },
    data: { signatureExpiresAt: new Date(Date.now() - 1000) },
  });

  const missingHorizon = {
    getTransaction: async () => {
      const error = new Error("not found") as Error & { response?: { status: number } };
      error.response = { status: 404 };
      throw error;
    },
    getOperations: async () => ({ records: [] }),
  };
  const expiryEngine = new PaymentEngineService(
    prisma,
    audit,
    missingHorizon as unknown as import("./stellar-horizon.service").StellarHorizonService,
  );
  await assert.rejects(
    expiryEngine.reconcileIntent(context, expiringIntent.id),
    /signature time bound has elapsed, but Horizon has not provided evidence of non-inclusion; the signed reservation remains held/,
  );
  const unresolvedExpiry = await prisma.paymentIntent.findUniqueOrThrow({ where: { id: expiringIntent.id } });
  assert.equal(unresolvedExpiry.status, "SIGNED");
  assert.equal(unresolvedExpiry.submittedAt, null);

  const indexedIntent = await engine.createIntent(context, {
    agentId: activeAgentId,
    amount: "1.5",
    assetId: "native",
    recipient: destination.publicKey(),
  }, "integration-signature-operation-index-delay-001");
  const indexedTransaction = new TransactionBuilder(new Account(source.publicKey(), "3"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination: destination.publicKey(),
      asset: Asset.native(),
      amount: "1.5",
    }))
    .setTimeout(180)
    .build();
  indexedTransaction.sign(source);
  await engine.reserveSignedTransaction(context, indexedIntent.id, indexedTransaction.toXdr());
  await prisma.paymentIntent.update({
    where: { id: indexedIntent.id },
    data: { signatureExpiresAt: new Date(Date.now() - 1000) },
  });
  const delayedOperationsHorizon = {
    getTransaction: async () => ({
      hash: Buffer.from(indexedTransaction.hash()).toString("hex"),
      source_account: source.publicKey(),
      successful: true,
      ledger: 6476001,
      memo_type: "none",
      memo: null,
    }),
    getOperations: async () => {
      const error = new Error("operation not indexed yet") as Error & { response?: { status: number } };
      error.response = { status: 404 };
      throw error;
    },
  };
  const delayedOperationsEngine = new PaymentEngineService(
    prisma,
    audit,
    delayedOperationsHorizon as unknown as import("./stellar-horizon.service").StellarHorizonService,
  );
  await assert.rejects(
    delayedOperationsEngine.reconcileIntent(context, indexedIntent.id),
    /operation record is not yet available/,
  );
  const stillSigned = await prisma.paymentIntent.findUniqueOrThrow({ where: { id: indexedIntent.id } });
  assert.equal(stillSigned.status, "SIGNED");
});

test("owner cannot approve an intent created under a superseded policy version", async () => {
  await engine.savePolicy(context, activeAgentId, {
    enabled: true,
    maxPerTransaction: "25",
    dailyLimit: "100",
    approvalThreshold: "10",
    allowedAssets: ["native"],
    allowedRecipients: [recipient],
  });
  const intent = await engine.createIntent(context, {
    agentId: activeAgentId, amount: "10", assetId: "native", recipient,
  }, "integration-intent-stale-policy");
  assert.equal(intent.status, "PENDING_HUMAN_APPROVAL");
  await engine.savePolicy(context, activeAgentId, {
    enabled: true,
    maxPerTransaction: "25",
    dailyLimit: "100",
    approvalThreshold: "10",
    allowedAssets: ["native"],
    allowedRecipients: [recipient],
  });
  await assert.rejects(
    engine.decideIntent({ ...context, userId: approverUserId }, intent.id, "APPROVE"),
    /policy changed after this intent was created/,
  );
  const unchanged = await prisma.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
  assert.equal(unchanged.status, "PENDING_HUMAN_APPROVAL");
});

test("PostgreSQL rejects cross-tenant agent, policy and credential references", async () => {
  const foreignOrganization = await prisma.organization.create({
    data: { name: "Foreign Tenant Integration Test", slug: `foreign-payment-${suffix}` },
  });
  const foreignAgent = await prisma.agent.create({
    data: { organizationId: foreignOrganization.id, name: "Foreign Tenant Agent", status: "ACTIVE" },
  });
  const foreignPolicy = await prisma.paymentPolicy.create({
    data: {
      organizationId: foreignOrganization.id,
      agentId: foreignAgent.id,
      enabled: true,
      maxPerTransaction: "25",
      dailyLimit: "100",
      approvalThreshold: "10",
      allowedAssets: ["native"],
      allowedRecipients: [recipient],
    },
  });
  const foreignCredential = await prisma.agentCredential.create({
    data: {
      organizationId: foreignOrganization.id,
      agentId: foreignAgent.id,
      createdByUserId: userId,
      label: "foreign tenant test credential",
      tokenPrefix: "test_only",
      tokenHash: `test-${suffix}-foreign-credential`,
      expiresAt: new Date(Date.now() + 60_000),
    },
  });

  await assert.rejects(
    prisma.paymentPolicy.create({
      data: {
        organizationId,
        agentId: foreignAgent.id,
        enabled: true,
        maxPerTransaction: "25",
        dailyLimit: "100",
        approvalThreshold: "10",
        allowedAssets: ["native"],
        allowedRecipients: [recipient],
      },
    }),
    /Foreign key constraint (?:failed|violated)/,
    "a policy cannot bind an agent owned by another organization",
  );

  await assert.rejects(
    prisma.agentCredential.create({
      data: {
        organizationId,
        agentId: foreignAgent.id,
        createdByUserId: userId,
        label: "cross-tenant credential",
        tokenPrefix: "test_only",
        tokenHash: `test-${suffix}-cross-tenant-credential`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    }),
    /Foreign key constraint (?:failed|violated)/,
    "a credential cannot bind an agent owned by another organization",
  );

  await assert.rejects(
    prisma.paymentIntent.create({
      data: {
        organizationId,
        agentId: activeAgentId,
        policyId: foreignPolicy.id,
        idempotencyKey: `cross-tenant-policy-${suffix}`,
        amount: "1",
        assetId: "native",
        recipient,
        status: "READY_FOR_OWNER_SIGNATURE",
        decisionReason: "database tenant-boundary negative test",
        policyVersion: 1,
      },
    }),
    /Foreign key constraint (?:failed|violated)/,
    "an intent cannot reference another tenant's payment policy",
  );

  await assert.rejects(
    prisma.paymentIntent.create({
      data: {
        organizationId,
        agentId: activeAgentId,
        policyId: (await prisma.paymentPolicy.findUniqueOrThrow({ where: { organizationId_agentId: { organizationId, agentId: activeAgentId } } })).id,
        createdByCredentialId: foreignCredential.id,
        idempotencyKey: `cross-tenant-credential-${suffix}`,
        amount: "1",
        assetId: "native",
        recipient,
        status: "READY_FOR_OWNER_SIGNATURE",
        decisionReason: "database credential-boundary negative test",
        policyVersion: 1,
      },
    }),
    /Foreign key constraint (?:failed|violated)/,
    "an intent cannot attribute creation to another tenant's credential",
  );
});
