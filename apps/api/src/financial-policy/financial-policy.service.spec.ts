import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { PaymentAuthorizationDecision, Prisma } from "@prisma/client";
import { FinancialPolicyService } from "./financial-policy.service";

const future = new Date(Date.now() + 60_000);
const request = {
  id: "authorization-1",
  organizationId: "org-1",
  agentId: "agent-1",
  policyId: "policy-1",
  requestedByUserId: "requester-1",
  amount: new Prisma.Decimal("2"),
  assetCode: "XLM",
  network: "stellar-testnet",
  recipient: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  status: "PENDING_APPROVAL",
  expiresAt: future,
};

function fixture(overrides: Record<string, unknown> = {}, frozen = false) {
  let updated: unknown;
  let auditEvent: unknown;
  const tx: any = {
    paymentAuthorizationRequest: {
      findFirst: async () => ({ ...request, ...overrides }),
      update: async (args: any) => {
        updated = args;
        return { ...request, status: args.data.status, approvedByUserId: args.data.approvedByUserId };
      },
    },
    organizationPaymentControl: { findUnique: async () => frozen ? { frozen: true } : null },
    agent: { findFirst: async () => ({ id: "agent-1" }) },
    agentSpendingPolicy: {
      findFirst: async () => ({
        id: "policy-1",
        agentId: "agent-1",
        perTransactionLimit: new Prisma.Decimal("10"),
        dailyLimit: new Prisma.Decimal("100"),
        monthlyLimit: new Prisma.Decimal("1000"),
        approvalThreshold: new Prisma.Decimal("1"),
        allowedRecipients: [request.recipient],
        allowedNetworks: ["stellar-testnet"],
      }),
    },
  };
  tx.paymentAuthorizationRequest.aggregate = async () => ({ _sum: { amount: new Prisma.Decimal("0") } });
  const prisma: any = { $transaction: async (callback: (value: any) => unknown) => callback(tx) };
  const audit: any = { recordInTransaction: async (_tx: unknown, event: unknown) => { auditEvent = event; } };
  return {
    service: new FinancialPolicyService(prisma as never, audit as never),
    get updated() { return updated; },
    get auditEvent() { return auditEvent; },
  };
}

test("requester cannot approve their own payment authorization", async () => {
  const f = fixture();
  await assert.rejects(
    () => f.service.decide("org-1", "requester-1", "authorization-1", PaymentAuthorizationDecision.APPROVE),
    (error: unknown) => error instanceof ForbiddenException && /cannot approve their own payment/u.test(error.message),
  );
  assert.equal(f.updated, undefined);
  assert.equal(f.auditEvent, undefined);
});

test("expired payment authorization is marked EXPIRED and cannot be approved", async () => {
  const f = fixture({ expiresAt: new Date(Date.now() - 1) });
  await assert.rejects(
    () => f.service.decide("org-1", "approver-1", "authorization-1", PaymentAuthorizationDecision.APPROVE),
    (error: unknown) => error instanceof ConflictException && /has expired/u.test(error.message),
  );
  assert.equal((f.updated as any).data.status, "EXPIRED");
  assert.equal((f.auditEvent as any).action, "PAYMENT_AUTHORIZATION_EXPIRED");
});

test("only pending authorizations can receive a decision", async () => {
  const f = fixture({ status: "AUTHORIZED" });
  await assert.rejects(
    () => f.service.decide("org-1", "approver-1", "authorization-1", PaymentAuthorizationDecision.APPROVE),
    (error: unknown) => error instanceof ConflictException && /no longer awaiting approval/u.test(error.message),
  );
  assert.equal(f.updated, undefined);
});

test("a distinct approver can authorize a valid pending Testnet payment", async () => {
  const f = fixture();
  const result = await f.service.decide("org-1", "approver-2", "authorization-1", PaymentAuthorizationDecision.APPROVE, "Reviewed");
  assert.equal(result.status, "AUTHORIZED");
  assert.equal((f.updated as any).data.approvedByUserId, "approver-2");
  assert.equal((f.auditEvent as any).action, "PAYMENT_APPROVAL_GRANTED");
});

test("emergency payment freeze blocks a distinct approver", async () => {
  const f = fixture({}, true);
  await assert.rejects(
    () => f.service.decide("org-1", "approver-3", "authorization-1", PaymentAuthorizationDecision.APPROVE),
    (error: unknown) => error instanceof ForbiddenException && /Emergency payment freeze is active/u.test(error.message),
  );
  assert.equal(f.updated, undefined);
  assert.equal(f.auditEvent, undefined);
});

test("release policy rejects non-XLM assets and non-Testnet networks", async () => {
  const prisma: any = {
    agent: { findFirst: async () => ({ id: "agent-1" }) },
    $transaction: async () => { throw new Error("database transaction must not start for unsupported scope"); },
  };
  const audit: any = { recordInTransaction: async () => undefined };
  const service = new FinancialPolicyService(prisma as never, audit as never);
  await assert.rejects(
    () => service.configurePolicy("org-1", "owner-1", {
      assetCode: "USDC",
      perTransactionLimit: "10",
      dailyLimit: "100",
      monthlyLimit: "1000",
      approvalThreshold: "5",
      allowedRecipients: ["G" + "A".repeat(55)],
      allowedNetworks: ["stellar-testnet"],
    }),
    (error: unknown) => error instanceof ConflictException && /native XLM on Stellar Testnet only/u.test(error.message),
  );
});

test("payment authorization rejects Mainnet and non-native assets before database access", async () => {
  const prisma: any = {
    paymentAuthorizationRequest: {
      findUnique: async () => { throw new Error("database must not be queried for unsupported scope"); },
    },
  };
  const audit: any = { recordInTransaction: async () => undefined };
  const service = new FinancialPolicyService(prisma as never, audit as never);
  await assert.rejects(
    () => service.requestAuthorization("org-1", "requester-1", {
      agentId: "00000000-0000-4000-8000-000000000001",
      idempotencyKey: "unsupported-scope-01",
      amount: "1",
      assetCode: "XLM",
      network: "stellar-mainnet",
      recipient: "GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL",
      sourceAddress: "GAEZFJEZKUGCDRQWXIZGZ4FMLCSYQ2CQDCNDRSH2KBE34X4HHUSAEGCQ",
    }),
    (error: unknown) => error instanceof ConflictException && /native XLM on Stellar Testnet/u.test(error.message),
  );
});
