import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Account, Asset, BASE_FEE, Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { TestnetPaymentExecutionService, TestnetEnvelopeSubmitter } from "./testnet-payment-execution.service";

const sourceKey = Keypair.random();
const destination = Keypair.random().publicKey();
const other = Keypair.random().publicKey();
const AMOUNT = "2.5000000";
function buildSigned(options: { destination?: string; amount?: string; sign?: boolean; timeout?: number } = {}): string {
  const tx = new TransactionBuilder(new Account(sourceKey.publicKey(), "100"), { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.payment({ destination: options.destination ?? destination, asset: Asset.native(), amount: options.amount ?? AMOUNT }))
    .setTimeout(options.timeout ?? 120).build();
  if (options.sign !== false) tx.sign(sourceKey);
  return tx.toXdr();
}
function hashOf(xdr: string): string {
  const parsed = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
  if ("innerTransaction" in parsed) throw new Error("unexpected fee bump");
  return Buffer.from(parsed.hash()).toString("hex");
}
function fixture(overrides: Record<string, unknown> = {}, options: { frozen?: boolean; submitError?: boolean; reconcileError?: boolean } = {}) {
  const authorization = { id: "authorization-1", organizationId: "org-1", status: "AUTHORIZED", network: "stellar-testnet",
    assetCode: "XLM", sourceAddress: sourceKey.publicKey(), recipient: destination, amount: new Prisma.Decimal("2.5"),
    expiresAt: new Date(Date.now() + 300_000), stellarTransactionHash: null, ...overrides };
  const submitted: string[] = []; const reconciled: string[] = [];
  const prisma: any = { paymentAuthorizationRequest: {
    findFirst: async () => authorization,
    updateMany: async (args: any) => {
      if (authorization.id !== args.where.id || authorization.organizationId !== args.where.organizationId ||
          authorization.status !== args.where.status || authorization.stellarTransactionHash !== args.where.stellarTransactionHash ||
          (args.where.expiresAt?.gt && authorization.expiresAt <= args.where.expiresAt.gt)) return { count: 0 };
      Object.assign(authorization, args.data);
      return { count: 1 };
    },
  }, organizationPaymentControl: { findUnique: async () => options.frozen ? { frozen: true } : null } };
  const reconciliation: any = { verify: async (_org: string, _actor: string, id: string, hash: string) => {
    reconciled.push(hash); if (options.reconcileError) throw new ConflictException("reconciliation unavailable");
    return { ...authorization, id, status: "EXECUTED", stellarTransactionHash: hash };
  }};
  const submitter: TestnetEnvelopeSubmitter = { submit: async (xdr: string) => {
    submitted.push(xdr); if (options.submitError) throw new Error("horizon rejected"); return { hash: hashOf(xdr) };
  }};
  const service = new TestnetPaymentExecutionService(prisma as never, reconciliation as never, submitter);
  return { service, authorization, submitted, reconciled };
}
test("executes a wallet-signed envelope and reconciles ledger evidence", async () => {
  const f = fixture(); const xdr = buildSigned();
  const result = await f.service.execute("org-1", "operator-1", "authorization-1", xdr);
  assert.equal(result.status, "EXECUTED"); assert.equal(result.transactionHash, hashOf(xdr));
  assert.equal(f.submitted.length, 1); assert.deepEqual(f.reconciled, [hashOf(xdr)]);
});
test("returns an already executed authorization without submitting again", async () => {
  const xdr = buildSigned();
  const f = fixture({ status: "EXECUTED", stellarTransactionHash: hashOf(xdr) });
  const result = await f.service.execute("org-1", "operator-1", "authorization-1", xdr);
  assert.equal(result.status, "EXECUTED"); assert.equal(result.transactionHash, hashOf(xdr)); assert.equal(f.submitted.length, 0);
});
test("rejects non-authorized, expired, frozen and unsupported authorizations before submission", async (t) => {
  for (const [label, overrides, options] of [
    ["pending approval", { status: "PENDING_APPROVAL" }, {}], ["expired", { expiresAt: new Date(Date.now() - 1) }, {}],
    ["frozen organization", {}, { frozen: true }], ["non-XLM asset", { assetCode: "USDC" }, {}], ["mainnet", { network: "stellar-mainnet" }, {}],
  ] as const) await t.test(label, async () => {
    const f = fixture(overrides, options);
    await assert.rejects(() => f.service.execute("org-1", "operator-1", "authorization-1", buildSigned()),
      (error: unknown) => error instanceof ConflictException);
    assert.equal(f.submitted.length, 0);
  });
});
test("rejects envelopes that do not match authorization without submitting", async (t) => {
  for (const [label, xdr, pattern] of [
    ["wrong destination", buildSigned({ destination: other }), /DESTINATION_MISMATCH/u],
    ["wrong amount", buildSigned({ amount: "9.0000000" }), /AMOUNT_MISMATCH/u],
    ["unsigned", buildSigned({ sign: false }), /SIGNATURE_MISSING/u],
    ["outlives authorization", buildSigned({ timeout: 600 }), /TIMEBOUND_INVALID/u],
    ["missing envelope", "", /signed Stellar transaction envelope is required/u],
  ] as const) await t.test(label, async () => {
    const f = fixture();
    await assert.rejects(() => f.service.execute("org-1", "operator-1", "authorization-1", xdr),
      (error: unknown) => error instanceof ConflictException && pattern.test(error.message));
    assert.equal(f.submitted.length, 0);
  });
});
test("reconciles successfully when duplicate submission already landed", async () => {
  const f = fixture({}, { submitError: true }); const xdr = buildSigned();
  const result = await f.service.execute("org-1", "operator-1", "authorization-1", xdr);
  assert.equal(result.status, "EXECUTED"); assert.deepEqual(f.reconciled, [hashOf(xdr)]);
});
test("does not claim success when submission and reconciliation both fail", async () => {
  const f = fixture({}, { submitError: true, reconcileError: true });
  await assert.rejects(() => f.service.execute("org-1", "operator-1", "authorization-1", buildSigned()),
    /rejected the signed transaction\. It was not executed/u);
});
test("surfaces the transaction hash when reconciliation is pending after submission", async () => {
  const f = fixture({}, { reconcileError: true }); const xdr = buildSigned();
  await assert.rejects(() => f.service.execute("org-1", "operator-1", "authorization-1", xdr),
    (error: unknown) => error instanceof ConflictException && error.message.includes(hashOf(xdr)));
});

test("atomically reserves one signed transaction and blocks a concurrent different envelope", async () => {
  const f = fixture();
  const first = buildSigned({ timeout: 120 });
  const second = buildSigned({ timeout: 121 });
  const results = await Promise.allSettled([
    f.service.execute("org-1", "operator-1", "authorization-1", first),
    f.service.execute("org-1", "operator-1", "authorization-1", second),
  ]);
  assert.equal(f.submitted.length, 1);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(f.authorization.status, "EXECUTING");
  assert.equal(f.authorization.stellarTransactionHash, hashOf(f.submitted[0]!));
});

test("an EXECUTING authorization can retry only the reserved transaction hash", async () => {
  const original = buildSigned({ timeout: 120 });
  const f = fixture({ status: "EXECUTING", stellarTransactionHash: hashOf(original), expiresAt: new Date(Date.now() - 1) });
  const result = await f.service.execute("org-1", "operator-1", "authorization-1", original);
  assert.equal(result.status, "EXECUTED");
  assert.equal(f.submitted.length, 1);
  await assert.rejects(() => f.service.execute("org-1", "operator-1", "authorization-1", buildSigned({ timeout: 121 })),
    (error: unknown) => error instanceof ConflictException);
  assert.equal(f.submitted.length, 1);
});
