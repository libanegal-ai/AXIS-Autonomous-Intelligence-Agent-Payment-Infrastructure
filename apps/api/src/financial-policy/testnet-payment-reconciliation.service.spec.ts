import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";

const HASH = "a".repeat(64);
const SOURCE = "GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL";
const DESTINATION = "GAEZFJEZKUGCDRQWXIZGZ4FMLCSYQ2CQDCNDRSH2KBE34X4HHUSAEGCQ";

function fixture(overrides: Record<string, unknown> = {}) {
  const authorization = {
    id: "authorization-1",
    organizationId: "org-1",
    status: "AUTHORIZED",
    network: "stellar-testnet",
    assetCode: "XLM",
    sourceAddress: SOURCE,
    recipient: DESTINATION,
    amount: new Prisma.Decimal("10"),
    createdAt: new Date(Date.now() - 30_000),
    expiresAt: new Date(Date.now() + 60_000),
    stellarTransactionHash: null,
    ...overrides,
  };
  const txRecord = {
    hash: HASH, successful: true, ledger_attr: 123456,
    source_account: SOURCE, memo_type: "none",
    created_at: new Date().toISOString(),
  };
  const operation: Record<string, unknown> = {
    type: "payment", from: SOURCE, to: DESTINATION,
    amount: "10.0000000", asset_type: "native",
  };
  const prisma: any = {
    $transaction: async (callback: (tx: any) => unknown) => callback(prisma),
    connectedWallet: { findFirst: async () => ({ id: "wallet-1" }) },
    paymentAuthorizationRequest: {
      findFirst: async () => authorization,
      updateMany: async () => ({ count: 1 }),
    },
  };
  const audit: any = {
    record: async () => undefined,
    recordInTransaction: async () => undefined,
  };
  const service = new TestnetPaymentReconciliationService(prisma as never, audit as never);
  (service as any).horizon = {
    transactions: () => ({ transaction: () => ({ call: async () => txRecord }) }),
    operations: () => ({ forTransaction: () => ({ limit: () => ({ call: async () => ({ records: [operation] }) }) }) }),
  };
  return { service, authorization, prisma, audit, operation, txRecord };
}

test("rejects malformed transaction hashes before Horizon access", async () => {
  const { service } = fixture();
  await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", "bad-hash"),
    (error: unknown) => error instanceof ConflictException);
});

test("rejects a missing organization-scoped authorization", async () => {
  const { service, prisma } = fixture();
  prisma.paymentAuthorizationRequest.findFirst = async () => null as never;
  await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
    /Payment authorization not found/);
});

test("rejects non-authorized, expired, and unsupported authorizations before Horizon access", async (t) => {
  for (const overrides of [
    { status: "PENDING_APPROVAL" },
    { expiresAt: new Date(Date.now() - 1) },
    { network: "stellar-mainnet" },
    { assetCode: "USDC" },
    { sourceAddress: null },
  ]) {
    await t.test(JSON.stringify(overrides), async () => {
      const { service } = fixture(overrides);
      await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
        (error: unknown) => error instanceof ConflictException);
    });
  }
});

test("rejects reconciliation after the source wallet link is revoked", async () => {
  const { service, prisma } = fixture();
  prisma.connectedWallet.findFirst = async () => null;
  let updates = 0;
  prisma.paymentAuthorizationRequest.updateMany = async () => { updates += 1; return { count: 1 }; };
  await assert.rejects(
    () => service.verify("org-1", "user-1", "authorization-1", HASH),
    /Source wallet link was revoked or is no longer verified/u,
  );
  assert.equal(updates, 0, "revoked wallet must not advance payment state");
});

test("rejects mismatched transaction source and memo", async (t) => {
  await t.test("source", async () => {
    const { service } = fixture();
    (service as any).horizon.transactions = () => ({
      transaction: () => ({ call: async () => ({ hash: HASH, successful: true, ledger_attr: 1, source_account: DESTINATION, memo_type: "none", created_at: new Date().toISOString() }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      (error: unknown) => error instanceof ConflictException);
  });
  await t.test("memo", async () => {
    const { service } = fixture();
    (service as any).horizon.transactions = () => ({
      transaction: () => ({ call: async () => ({ hash: HASH, successful: true, ledger_attr: 1, source_account: SOURCE, memo_type: "text", created_at: new Date().toISOString() }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      (error: unknown) => error instanceof ConflictException);
  });
});

test("rejects Horizon transactions outside the authorization window", async (t) => {
  await t.test("before authorization creation", async () => {
    const { service, authorization } = fixture();
    (service as any).horizon.transactions = () => ({
      transaction: () => ({ call: async () => ({
        hash: HASH, successful: true, ledger_attr: 123456, source_account: SOURCE, memo_type: "none",
        created_at: new Date(authorization.createdAt.getTime() - 1).toISOString(),
      }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      /timestamp is outside the authorization window/u);
  });
  await t.test("after authorization expiry", async () => {
    const { service, authorization } = fixture();
    (service as any).horizon.transactions = () => ({
      transaction: () => ({ call: async () => ({
        hash: HASH, successful: true, ledger_attr: 123456, source_account: SOURCE, memo_type: "none",
        created_at: new Date(authorization.expiresAt.getTime() + 1).toISOString(),
      }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      /timestamp is outside the authorization window/u);
  });
  await t.test("missing or malformed timestamp", async () => {
    const { service } = fixture();
    (service as any).horizon.transactions = () => ({
      transaction: () => ({ call: async () => ({
        hash: HASH, successful: true, ledger_attr: 123456, source_account: SOURCE, memo_type: "none",
        created_at: "not-a-timestamp",
      }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      /timestamp is outside the authorization window/u);
  });
});

test("rechecks authorization expiry after Horizon responds", async () => {
  const { service, authorization } = fixture();
  (service as any).horizon.transactions = () => ({
    transaction: () => ({ call: async () => {
      authorization.expiresAt = new Date(Date.now() - 1);
      return {
        hash: HASH, successful: true, ledger_attr: 123456, source_account: SOURCE, memo_type: "none",
        created_at: new Date().toISOString(),
      };
    } }),
  });
  await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
    /Payment authorization has expired/u);
});

test("rejects multiple operations and mismatched payment details", async (t) => {
  await t.test("multiple operations", async () => {
    const { service } = fixture();
    (service as any).horizon.operations = () => ({
      forTransaction: () => ({ limit: () => ({ call: async () => ({ records: [{ type: "payment" }, { type: "manage_data" }] }) }) }),
    });
    await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
      (error: unknown) => error instanceof ConflictException);
  });
  for (const field of ["from", "to", "amount", "asset_type", "type"] as const) {
    await t.test(field, async () => {
      const { service, operation } = fixture();
      operation[field] = field === "amount" ? "9" : "mismatch";
      await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
        (error: unknown) => error instanceof ConflictException);
    });
  }
});

test("sets EXECUTED conditionally and writes the independent-verification audit event", async () => {
  const { service, prisma, audit } = fixture();
  let updateArgs: { where: Record<string, unknown>; data: Record<string, unknown> } | undefined;
  let auditInput: Record<string, unknown> | undefined;
  prisma.paymentAuthorizationRequest.updateMany = async (args: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
    updateArgs = args;
    return { count: 1 };
  };
  (audit as any).recordInTransaction = async (_tx: unknown, input: Record<string, unknown>) => { auditInput = input; };
  const result = await service.verify("org-1", "user-1", "authorization-1", HASH.toUpperCase());
  assert.equal(updateArgs?.where.status, "AUTHORIZED");
  assert.equal(updateArgs?.where.stellarTransactionHash, null);
  assert.ok((updateArgs?.where.expiresAt as { gt: Date } | undefined)?.gt instanceof Date);
  assert.equal(updateArgs?.data.status, "EXECUTED");
  assert.equal(updateArgs?.data.stellarTransactionHash, HASH);
  assert.equal(updateArgs?.data.stellarLedger, 123456);
  assert.equal(auditInput?.action, "PAYMENT_EXECUTION_INDEPENDENTLY_VERIFIED");
  assert.equal(result?.id, "authorization-1");
});

test("returns an already reconciled matching transaction idempotently", async () => {
  const { service, prisma } = fixture({ status: "EXECUTED", stellarTransactionHash: HASH });
  prisma.paymentAuthorizationRequest.updateMany = async () => { throw new Error("must not update twice"); };
  const result = await service.verify("org-1", "user-1", "authorization-1", HASH);
  assert.equal(result?.status, "EXECUTED");
});

test("rejects a concurrent or previously consumed authorization without overwriting it", async () => {
  const { service, prisma } = fixture();
  const originalFind = prisma.paymentAuthorizationRequest.findFirst;
  let reads = 0;
  prisma.paymentAuthorizationRequest.findFirst = async () => {
    reads += 1;
    if (reads === 1) return await originalFind();
    return { id: "authorization-1", status: "EXECUTED", stellarTransactionHash: "b".repeat(64) } as never;
  };
  prisma.paymentAuthorizationRequest.updateMany = async () => ({ count: 0 });
  await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
    /Authorization was reconciled or changed concurrently/);
});

test("matches fractional amounts formatted to Horizon 7-decimal precision", async () => {
  const { service, operation } = fixture({ amount: new Prisma.Decimal("1.25") });
  operation.amount = "1.2500000";
  const result = await service.verify("org-1", "user-1", "authorization-1", HASH);
  assert.equal(result?.id, "authorization-1");
});

test("rejects authorized amounts exceeding Stellar 7-decimal precision", async () => {
  const { service, operation } = fixture({ amount: new Prisma.Decimal("1.12345678") });
  operation.amount = "1.1234568";
  await assert.rejects(() => service.verify("org-1", "user-1", "authorization-1", HASH),
    /exceeds Stellar's 7-decimal precision/);
});
