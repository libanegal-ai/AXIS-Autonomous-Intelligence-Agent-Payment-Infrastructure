import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { Keypair } from "@stellar/stellar-sdk";
import { AuditService } from "../identity/audit.service";
import { AgentCredentialService } from "../identity/agent-credential.service";
import { AgentRuntimeController } from "../identity/agent-credential.controller";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { hashOpaqueSecret } from "../identity/credential-security";
import { WalletLinksService } from "../identity/wallet-links.service";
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
    await prisma.connectedWallet.create({
      data: {
        organizationId: organization.id,
        userId: requester.id,
        network: "stellar-testnet",
        address: sourceAddress,
        label: "Integration source wallet",
        status: "VERIFIED",
        verifiedAt: new Date(),
      },
    });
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

    const unlinkedSourceAddress = Keypair.random().publicKey();
    await assert.rejects(
      () => service.requestAuthorization(organization.id, requester.id, {
        ...input,
        idempotencyKey: "unlinked-wallet:" + suffix,
        sourceAddress: unlinkedSourceAddress,
      }),
      /must be SEP-53 verified and linked/u,
    );
    const unlinkedIntent = await prisma.paymentAuthorizationRequest.findUnique({
      where: { organizationId_idempotencyKey: { organizationId: organization.id, idempotencyKey: "unlinked-wallet:" + suffix } },
    });
    assert.equal(unlinkedIntent, null, "unlinked wallet must not create a payment authorization");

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

    const linkedSourceWallet = await prisma.connectedWallet.findFirstOrThrow({
      where: { organizationId: organization.id, network: "stellar-testnet", address: sourceAddress },
    });
    await prisma.connectedWallet.update({
      where: { id: linkedSourceWallet.id },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    await assert.rejects(
      () => service.requestAuthorization(organization.id, requester.id, input),
      /Source wallet must be SEP-53 verified and linked/u,
      "idempotent retry must not bypass a revoked source wallet link",
    );
    await assert.rejects(
      () => service.decide(organization.id, approver.id, intent.id, "APPROVE", "wallet link revoked"),
      /Source wallet link was revoked/u,
      "revoking the linked source wallet must block human approval",
    );
    await prisma.connectedWallet.update({
      where: { id: linkedSourceWallet.id },
      data: { status: "VERIFIED", revokedAt: null },
    });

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
            created_at: new Date().toISOString(),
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
    await prisma.connectedWallet.update({
      where: { id: linkedSourceWallet.id },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    await assert.rejects(
      () => reconciliation.verify(organization.id, approver.id, intent.id, transactionHash),
      /Source wallet link was revoked or is no longer verified/u,
      "revoking the linked source wallet must block reconciliation",
    );
    const stillAuthorized = await prisma.paymentAuthorizationRequest.findUniqueOrThrow({ where: { id: intent.id } });
    assert.equal(stillAuthorized.status, "AUTHORIZED");
    assert.equal(stillAuthorized.stellarTransactionHash, null);
    await prisma.connectedWallet.update({
      where: { id: linkedSourceWallet.id },
      data: { status: "VERIFIED", revokedAt: null },
    });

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
            created_at: new Date().toISOString(),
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

test("PostgreSQL exercises agent credential through policy, human approval and Horizon-stubbed reconciliation", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({
      data: { name: "Governed agent flow " + suffix, slug: "governed-agent-flow-" + suffix },
    });
    const issuer = await prisma.user.create({
      data: { email: "flow-issuer-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" },
    });
    const approver = await prisma.user.create({
      data: { email: "flow-approver-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" },
    });
    await prisma.membership.createMany({
      data: [
        { organizationId: organization.id, userId: issuer.id, role: "ADMIN" },
        { organizationId: organization.id, userId: approver.id, role: "ADMIN" },
      ],
    });
    const agent = await prisma.agent.create({
      data: { organizationId: organization.id, createdById: issuer.id, name: "Governed flow agent", status: "ACTIVE" },
    });
    const walletKey = Keypair.random();
    const recipient = Keypair.random().publicKey();
    const audit = new AuditService(prisma as never);
    const walletLinks = new WalletLinksService(prisma as never, audit);
    const challenge = await walletLinks.createChallenge({
      organizationId: organization.id,
      userId: issuer.id,
      address: walletKey.publicKey(),
      label: "Governed flow source",
      network: "stellar-testnet",
    });
    await walletLinks.verifyChallenge({
      organizationId: organization.id,
      userId: issuer.id,
      message: challenge.message,
      signature: Buffer.from(walletKey.signMessage(challenge.message)).toString("base64"),
    });

    await prisma.agentSpendingPolicy.create({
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

    const credentials = new AgentCredentialService(prisma as never, audit, new AuthRateLimiter());
    const issued = await credentials.issue(organization.id, issuer.id, {
      agentId: agent.id, label: "governed flow test", ttlDays: 7,
    });
    await credentials.activate(organization.id, issuer.id, issued.id);
    const policies = new FinancialPolicyService(prisma as never, audit);
    const runtime = new AgentRuntimeController(credentials, policies);
    const runtimeBody = {
      idempotencyKey: "governed-flow:" + suffix,
      amount: "2",
      assetCode: "XLM",
      network: "stellar-testnet",
      recipient,
      sourceAddress: walletKey.publicKey(),
    };
    await assert.rejects(
      () => runtime.createPaymentIntent("Bearer " + issued.credential, runtimeBody, crypto.randomUUID(), agent.id),
      /does not belong to the selected organization/u,
    );
    await assert.rejects(
      () => runtime.createPaymentIntent("Bearer " + issued.credential, runtimeBody, organization.id, crypto.randomUUID()),
      /does not belong to the selected agent/u,
    );
    const rejectedIntent = await prisma.paymentAuthorizationRequest.findUnique({
      where: {
        organizationId_idempotencyKey: {
          organizationId: organization.id,
          idempotencyKey: runtimeBody.idempotencyKey,
        },
      },
    });
    assert.equal(rejectedIntent, null, "identity-scope header mismatches must not create an intent");
    const intent = await runtime.createPaymentIntent(
      "Bearer " + issued.credential, runtimeBody, organization.id, agent.id,
    );
    assert.equal(intent.status, "PENDING_APPROVAL");
    assert.equal(intent.agentId, agent.id);
    assert.equal(intent.requestedByUserId, issuer.id, "issuer identity must be derived from the credential");

    await assert.rejects(
      () => policies.decide(organization.id, issuer.id, intent.id, "APPROVE"),
      /Requester cannot approve their own payment/u,
    );
    const decision = await policies.decide(organization.id, approver.id, intent.id, "APPROVE", "Distinct approver");
    assert.equal(decision.status, "AUTHORIZED");
    assert.equal(decision.approvedByUserId, approver.id);

    const transactionHash = "c".repeat(64);
    const reconciliation = new TestnetPaymentReconciliationService(prisma as never, audit);
    (reconciliation as any).horizon = {
      transactions: () => ({
        transaction: () => ({ call: async () => ({
          hash: transactionHash,
          successful: true,
          ledger_attr: 6_470_860,
          source_account: walletKey.publicKey(),
          memo_type: "none",
          created_at: new Date().toISOString(),
        }) }),
      }),
      operations: () => ({
        forTransaction: () => ({ limit: () => ({ call: async () => ({ records: [{
          type: "payment",
          from: walletKey.publicKey(),
          to: recipient,
          amount: "2.0000000",
          asset_type: "native",
        }] }) }) }),
      }),
    };
    const executed = await reconciliation.verify(organization.id, approver.id, intent.id, transactionHash);
    assert.equal(executed?.status, "EXECUTED");
    assert.equal(executed?.stellarTransactionHash, transactionHash);
    assert.equal(executed?.stellarLedger, 6_470_860);

    const auditVerification = await audit.verify(organization.id);
    assert.equal(auditVerification.verified, true);
    assert.equal(auditVerification.complete, true);
    assert.equal(auditVerification.checked, 7);
  } finally {
    await prisma.$disconnect();
  }
});


test("PostgreSQL enforces agent credential issue, activation, expiry and revocation lifecycle", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({
      data: { name: "Agent credential integration " + suffix, slug: "agent-cred-it-" + suffix },
    });
    const issuer = await prisma.user.create({
      data: { email: "agent-issuer-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" },
    });
    await prisma.membership.create({
      data: { organizationId: organization.id, userId: issuer.id, role: "ADMIN" },
    });
    const agent = await prisma.agent.create({
      data: { organizationId: organization.id, createdById: issuer.id, name: "Credential integration agent", status: "ACTIVE" },
    });
    const audit = new AuditService(prisma as never);
    const credentials = new AgentCredentialService(prisma as never, audit, new AuthRateLimiter());

    const issued = await credentials.issue(organization.id, issuer.id, {
      agentId: agent.id, label: "integration runtime", ttlDays: 7,
    });
    assert.equal(issued.secretShownOnce, true);
    assert.match(issued.credential, /^aionx_ag_[A-Za-z0-9_-]{43}$/u);
    const persisted = await prisma.agentCredential.findUniqueOrThrow({ where: { id: issued.id } });
    assert.equal(persisted.tokenHash, hashOpaqueSecret(issued.credential));
    assert.equal(persisted.activatedAt, null);
    assert.equal(persisted.scopes.join(","), "payment_intents:create");

    await assert.rejects(() => credentials.authenticate(issued.credential), /inactive, expired, revoked/u);
    const activated = await credentials.activate(organization.id, issuer.id, issued.id);
    assert.ok(activated.activatedAt);
    const identity = await credentials.authenticate(issued.credential);
    assert.equal(identity.organizationId, organization.id);
    assert.equal(identity.agentId, agent.id);
    assert.equal(identity.issuedByUserId, issuer.id);

    await credentials.revoke(organization.id, issuer.id, issued.id);
    await assert.rejects(() => credentials.authenticate(issued.credential), /inactive, expired, revoked/u);
    const finalRecord = await prisma.agentCredential.findUniqueOrThrow({ where: { id: issued.id } });
    assert.ok(finalRecord.revokedAt);
    const verification = await audit.verify(organization.id);
    assert.equal(verification.verified, true);
    assert.equal(verification.checked, 3);
  } finally {
    await prisma.$disconnect();
  }
});


test("PostgreSQL consumes a SEP-53 wallet-link challenge once under concurrent verification", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({
      data: { name: "Wallet link integration " + suffix, slug: "wallet-link-it-" + suffix },
    });
    const owner = await prisma.user.create({
      data: { email: "wallet-owner-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" },
    });
    await prisma.membership.create({
      data: { organizationId: organization.id, userId: owner.id, role: "ADMIN" },
    });

    const pair = Keypair.random();
    const audit = new AuditService(prisma as never);
    const walletLinks = new WalletLinksService(prisma as never, audit);
    const challenge = await walletLinks.createChallenge({
      organizationId: organization.id,
      userId: owner.id,
      address: pair.publicKey(),
      label: "PostgreSQL integration wallet",
      network: "stellar-testnet",
    });
    assert.ok(challenge.challengeId);
    assert.match(challenge.message, /AION X WALLET LINK PROOF/u);
    const signature = Buffer.from(pair.signMessage(challenge.message)).toString("base64");

    const attempts = await Promise.allSettled([
      walletLinks.verifyChallenge({ organizationId: organization.id, userId: owner.id, message: challenge.message, signature }),
      walletLinks.verifyChallenge({ organizationId: organization.id, userId: owner.id, message: challenge.message, signature }),
    ]);
    assert.equal(attempts.filter((attempt) => attempt.status === "fulfilled").length, 1,
      "exactly one concurrent verifier may consume the challenge");
    assert.equal(attempts.filter((attempt) => attempt.status === "rejected").length, 1,
      "the competing replay must be rejected");

    const wallets = await prisma.connectedWallet.findMany({
      where: { organizationId: organization.id, userId: owner.id, network: "stellar-testnet", address: pair.publicKey(), status: "VERIFIED" },
    });
    assert.equal(wallets.length, 1);
    const persistedChallenge = await prisma.walletLinkChallenge.findFirst({
      where: { organizationId: organization.id, createdByUserId: owner.id, address: pair.publicKey() },
    });
    assert.ok(persistedChallenge?.consumedAt);
    const verification = await audit.verify(organization.id);
    assert.equal(verification.verified, true);
    assert.equal(verification.complete, true);
    assert.equal(verification.checked, 2);
  } finally {
    await prisma.$disconnect();
  }
});
