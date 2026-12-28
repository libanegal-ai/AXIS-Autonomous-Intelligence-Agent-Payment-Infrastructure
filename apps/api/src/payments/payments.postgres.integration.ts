import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { Keypair } from "@stellar/stellar-sdk";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { PaymentsService } from "./payments.service";

test("payment policy, idempotency, human approvals and Horizon reconciliation", async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for payment PostgreSQL integration tests.");
  }
  const prisma = new PrismaService();
  await prisma.$connect();
  const audit = new AuditService(prisma);
  const payments = new PaymentsService(prisma, audit);
  const suffix = randomUUID();
  const organization = await prisma.organization.create({
    data: { name: "AION X payment integration test", slug: "aionx-pay-" + suffix },
  });
  const users = await Promise.all([0, 1, 2].map((index) => prisma.user.create({
    data: { email: "aionx-pay-" + index + "-" + suffix + "@example.invalid", passwordHash: "test-only", status: "ACTIVE" },
  })));
  await prisma.membership.createMany({
    data: users.map((user) => ({ organizationId: organization.id, userId: user.id, role: "OPERATOR" })),
  });
  const sourceWallet = Keypair.random().publicKey();
  const destination = Keypair.random().publicKey();
  const transactionHash = "a".repeat(64);
  const originalFetch = globalThis.fetch;
  try {
    await payments.upsertPolicy({
      organizationId: organization.id, userId: users[0]!.id, assetCode: "XLM",
      maxPerTransaction: "5", maxDailyTotal: "6", approvalCount: 2, enabled: true,
    });
    const request = {
      organizationId: organization.id, userId: users[0]!.id, assetCode: "XLM",
      amount: "2.0000001", destination, idempotencyKey: "payment-test-" + suffix,
    };
    const first = await payments.createIntent(request);
    await assert.rejects(
      payments.createIntent({ ...request, idempotencyKey: "payment-precision-" + suffix, amount: "1.00000001" }),
      (error: unknown) => error instanceof Error && error.message.includes("7 fractional digits"),
    );
    const replay = await payments.createIntent(request);
    assert.equal(first.id, replay.id);
    await assert.rejects(
      payments.createIntent({ ...request, amount: "3" }),
      (error: unknown) => error instanceof Error && error.message.includes("different payment payload"),
    );
    await assert.rejects(
      payments.createIntent({ ...request, idempotencyKey: "payment-cap-" + suffix, amount: "5" }),
      (error: unknown) => error instanceof ForbiddenException,
    );
    await assert.rejects(
      payments.approve({ organizationId: organization.id, userId: users[0]!.id, intentId: first.id, decision: "APPROVE" }),
      (error: unknown) => error instanceof ForbiddenException,
    );
    const approval1 = await payments.approve({
      organizationId: organization.id, userId: users[1]!.id, intentId: first.id, decision: "APPROVE",
    });
    assert.equal(approval1.status, "PENDING_APPROVAL");
    const approval2 = await payments.approve({
      organizationId: organization.id, userId: users[2]!.id, intentId: first.id, decision: "APPROVE",
    });
    assert.equal(approval2.status, "APPROVED");
    await prisma.connectedWallet.create({
      data: {
        organizationId: organization.id, userId: users[1]!.id, network: "stellar-testnet",
        publicAddress: sourceWallet, status: "VERIFIED", verifiedAt: new Date(),
      },
    });
    const submission = await payments.recordSubmission({
      organizationId: organization.id, userId: users[1]!.id, intentId: first.id,
      transactionHash, sourceAddress: sourceWallet,
    });
    assert.equal(submission.status, "RECORDED");
    assert.ok("id" in submission);
    if (!("id" in submission)) throw new Error("Expected the first submission to return a stored execution.");
    const replayedSubmission = await payments.recordSubmission({
      organizationId: organization.id, userId: users[1]!.id, intentId: first.id,
      transactionHash, sourceAddress: sourceWallet,
    });
    assert.ok("id" in replayedSubmission);
    if (!("id" in replayedSubmission)) throw new Error("Expected the idempotent submission replay to return the stored execution.");
    assert.equal(replayedSubmission.id, submission.id);
    await assert.rejects(
      payments.recordSubmission({
        organizationId: organization.id, userId: users[1]!.id, intentId: first.id,
        transactionHash: "b".repeat(64), sourceAddress: sourceWallet,
      }),
      (error: unknown) => error instanceof Error && error.message.includes("already recorded"),
    );
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      const payload = url.endsWith("/operations?limit=200&order=asc")
        ? { _embedded: { records: [{
            type: "payment", source_account: sourceWallet, to: destination,
            amount: "2.0000001", asset_type: "native",
          }] } }
        : { successful: true, source_account: sourceWallet, memo_type: "none" };
      return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    const reconciled = await payments.reconcile({ organizationId: organization.id, userId: users[1]!.id, intentId: first.id });
    assert.equal(reconciled.status, "CONFIRMED");
    const replayedReconciliation = await payments.reconcile({ organizationId: organization.id, userId: users[1]!.id, intentId: first.id });
    assert.equal(replayedReconciliation.status, "CONFIRMED");
    // A policy update after intent creation must invalidate the old approval workflow.
    const stalePending = await payments.createIntent({
      ...request, amount: "1", idempotencyKey: "payment-stale-pending-" + suffix,
    });
    const staleFirstApproval = await payments.approve({
      organizationId: organization.id, userId: users[1]!.id, intentId: stalePending.id, decision: "APPROVE",
    });
    assert.equal(staleFirstApproval.status, "PENDING_APPROVAL");
    await payments.upsertPolicy({
      organizationId: organization.id, userId: users[0]!.id, assetCode: "XLM",
      maxPerTransaction: "5", maxDailyTotal: "6", approvalCount: 2, enabled: true,
    });
    await assert.rejects(
      payments.approve({ organizationId: organization.id, userId: users[2]!.id, intentId: stalePending.id, decision: "APPROVE" }),
      (error: unknown) => error instanceof ConflictException && error.message.includes("policy changed"),
    );

    // A policy update after approval must also block submission of the stale intent.
    await payments.upsertPolicy({
      organizationId: organization.id, userId: users[0]!.id, assetCode: "XLM",
      maxPerTransaction: "5", maxDailyTotal: "6", approvalCount: 1, enabled: true,
    });
    const staleApproved = await payments.createIntent({
      ...request, amount: "1", idempotencyKey: "payment-stale-approved-" + suffix,
    });
    const approvedUnderVersion = await payments.approve({
      organizationId: organization.id, userId: users[1]!.id, intentId: staleApproved.id, decision: "APPROVE",
    });
    assert.equal(approvedUnderVersion.status, "APPROVED");
    await payments.upsertPolicy({
      organizationId: organization.id, userId: users[0]!.id, assetCode: "XLM",
      maxPerTransaction: "5", maxDailyTotal: "6", approvalCount: 1, enabled: true,
    });
    await assert.rejects(
      payments.recordSubmission({
        organizationId: organization.id, userId: users[1]!.id, intentId: staleApproved.id,
        transactionHash: "b".repeat(64), sourceAddress: sourceWallet,
      }),
      (error: unknown) => error instanceof ConflictException && error.message.includes("policy changed"),
    );

    const auditCheck = await audit.verify(organization.id);
    assert.equal(auditCheck.verified, true);
  } finally {
    globalThis.fetch = originalFetch;
    // The CI PostgreSQL database is disposable. AuditEvent is intentionally append-only,
    // so leave the test tenant and its audit chain for the runner to discard with the database.
    await prisma.$disconnect();
  }
});
