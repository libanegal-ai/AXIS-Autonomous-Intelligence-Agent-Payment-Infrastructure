import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { PaymentAuthorizationDecision, Prisma } from "@prisma/client";
import { Keypair } from "@stellar/stellar-sdk";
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
  const audit: any = {
    record: async (event: unknown) => { auditEvent = event; },
    recordInTransaction: async (_tx: unknown, event: unknown) => { auditEvent = event; },
  };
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
  assert.equal(f.auditEvent, undefined);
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

test("agent credential can create an intent but is attributed to the agent, not a user", async () => {
  const recipient = Keypair.random().publicKey();
  const sourceAddress = Keypair.random().publicKey();
  const created: any[] = [];
  const audits: any[] = [];
  const credentialUpdates: any[] = [];
  const tx: any = {
    agent: { findFirst: async () => ({ id: "11111111-1111-4111-8111-111111111111" }) },
    agentCredential: {
      findFirst: async () => ({ id: "credential-1" }),
      update: async (args: any) => { credentialUpdates.push(args); return args; },
    },
    organizationPaymentControl: { findUnique: async () => null },
    agentSpendingPolicy: {
      findUnique: async () => ({
        id: "policy-1", agentId: "11111111-1111-4111-8111-111111111111", enabled: true,
        perTransactionLimit: new Prisma.Decimal("10"), dailyLimit: new Prisma.Decimal("100"),
        monthlyLimit: new Prisma.Decimal("1000"), approvalThreshold: new Prisma.Decimal("1"),
        allowedRecipients: [recipient], allowedNetworks: ["stellar-testnet"],
      }),
    },
    paymentAuthorizationRequest: {
      aggregate: async () => ({ _sum: { amount: new Prisma.Decimal("0") } }),
      create: async (args: any) => {
        const result = { id: "intent-1", ...args.data, amount: new Prisma.Decimal(args.data.amount) };
        created.push(result);
        return result;
      },
    },
  };
  const prisma: any = {
    paymentAuthorizationRequest: { findUnique: async () => null },
    $transaction: async (callback: (client: any) => unknown) => callback(tx),
  };
  const audit: any = { recordInTransaction: async (_tx: unknown, event: unknown) => { audits.push(event); } };
  const service = new FinancialPolicyService(prisma as never, audit as never);
  const result = await service.requestAuthorizationAsAgent(
    "org-1", "11111111-1111-4111-8111-111111111111", "credential-1",
    { idempotencyKey: "agent-intent-0001", amount: "2", assetCode: "XLM", network: "stellar-testnet", recipient, sourceAddress },
  );
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal(created[0].requestedByUserId, null);
  assert.equal(created[0].requestedByAgentId, "11111111-1111-4111-8111-111111111111");
  assert.equal(credentialUpdates.length, 1);
  assert.equal(audits[0].actorUserId, undefined);
  assert.equal(audits[0].actorAgentId, "11111111-1111-4111-8111-111111111111");
  assert.equal(audits[0].metadata.requesterType, "AGENT");
});

test("revoked agent credentials cannot create payment intents", async () => {
  const recipient = Keypair.random().publicKey();
  const sourceAddress = Keypair.random().publicKey();
  const tx: any = {
    agent: { findFirst: async () => ({ id: "11111111-1111-4111-8111-111111111111" }) },
    agentCredential: { findFirst: async () => null },
  };
  const prisma: any = {
    paymentAuthorizationRequest: { findUnique: async () => null },
    $transaction: async (callback: (client: any) => unknown) => callback(tx),
  };
  const service = new FinancialPolicyService(prisma as never, {} as never);
  await assert.rejects(
    () => service.requestAuthorizationAsAgent(
      "org-1", "11111111-1111-4111-8111-111111111111", "credential-revoked",
      { idempotencyKey: "agent-intent-0002", amount: "2", assetCode: "XLM", network: "stellar-testnet", recipient, sourceAddress },
    ),
    (error: unknown) => error instanceof ForbiddenException && /credential is no longer active/u.test(error.message),
  );
});
