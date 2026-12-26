import assert from "node:assert/strict";
import test from "node:test";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";

const validHash = "a".repeat(64);
function makeService(authorization: Record<string, unknown> | null) {
  const prisma = {
    paymentAuthorizationRequest: {
      findFirst: async () => authorization,
    },
  };
  const audit = { record: async () => undefined };
  return new TestnetPaymentReconciliationService(prisma as never, audit as never);
}

test("rejects malformed transaction hashes before database or Horizon access", async () => {
  const service = makeService(null);
  await assert.rejects(
    () => service.verify("org-1", "user-1", "auth-1", "not-a-hash"),
    /64-character Stellar transaction hash/,
  );
});

test("rejects a missing organization-scoped authorization", async () => {
  const service = makeService(null);
  await assert.rejects(
    () => service.verify("org-1", "user-1", "auth-1", validHash),
    /Payment authorization not found/,
  );
});

test("rejects non-authorized payment requests before Horizon access", async () => {
  const service = makeService({
    id: "auth-1",
    organizationId: "org-1",
    status: "PENDING_APPROVAL",
  });
  await assert.rejects(
    () => service.verify("org-1", "user-1", "auth-1", validHash),
    /Only an AUTHORIZED payment can be reconciled/,
  );
});

test("rejects expired authorizations before Horizon access", async () => {
  const service = makeService({
    id: "auth-1",
    organizationId: "org-1",
    status: "AUTHORIZED",
    network: "stellar-testnet",
    assetCode: "XLM",
    sourceAddress: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
    expiresAt: new Date(Date.now() - 60_000),
  });
  await assert.rejects(
    () => service.verify("org-1", "user-1", "auth-1", validHash),
    /Payment authorization has expired/,
  );
});

test("rejects unsupported network or asset before Horizon access", async () => {
  const service = makeService({
    id: "auth-1",
    organizationId: "org-1",
    status: "AUTHORIZED",
    network: "stellar-mainnet",
    assetCode: "USDC",
    sourceAddress: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
    expiresAt: new Date(Date.now() + 60_000),
  });
  await assert.rejects(
    () => service.verify("org-1", "user-1", "auth-1", validHash),
    /Only source-bound native XLM Stellar Testnet authorizations are supported/,
  );
});
