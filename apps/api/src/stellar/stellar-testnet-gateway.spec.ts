import assert from "node:assert/strict";
import test from "node:test";
import { Keypair } from "@stellar/stellar-sdk";
import { StellarPaymentIntent } from "./stellar-payment-boundary";
import { StellarTestnetGateway } from "./stellar-testnet-gateway";

const source = Keypair.random().publicKey();
const destination = Keypair.random().publicKey();
const issuer = Keypair.random().publicKey();

const intent: StellarPaymentIntent = {
  paymentId: "testnet-payment-001",
  organizationId: "org-testnet",
  walletId: source,
  network: "stellar-testnet",
  asset: { code: "USDC", issuer },
  amount: "1.2500000",
  destination,
  idempotencyKey: "testnet-payment-idem-001",
  authorizationId: "testnet-auth-001",
};

test("rejects non-testnet networks before any Horizon call", async () => {
  let called = false;
  const gateway = new StellarTestnetGateway({
    loadAccount: async () => {
      called = true;
      throw new Error("should not be called");
    },
  } as never);
  await assert.rejects(
    gateway.buildUnsignedPayment({ ...intent, network: "stellar-mainnet" }),
    /INVALID_TESTNET_PAYMENT_INTENT/u,
  );
  assert.equal(called, false);
});

test("rejects malformed public keys and invalid amounts", async () => {
  const gateway = new StellarTestnetGateway({
    loadAccount: async () => {
      throw new Error("should not be called");
    },
  } as never);
  await assert.rejects(
    gateway.buildUnsignedPayment({ ...intent, destination: "not-a-stellar-address" }),
    /INVALID_TESTNET_PAYMENT_INTENT/u,
  );
  await assert.rejects(
    gateway.buildUnsignedPayment({ ...intent, amount: "0" }),
    /INVALID_TESTNET_PAYMENT_INTENT/u,
  );
});

test("builds a real SDK unsigned envelope from a mocked trusted source account", async () => {
  const { Account } = await import("@stellar/stellar-sdk");
  const account = new Account(source, "100");
  const gateway = new StellarTestnetGateway({
    loadAccount: async (accountId: string) => {
      assert.equal(accountId, source);
      return account as never;
    },
  } as never);

  const built = await gateway.buildUnsignedPayment(intent);
  assert.equal(built.network, "stellar-testnet");
  assert.equal(built.sourceAccount, source);
  assert.equal(built.destination, destination);
  assert.equal(built.assetIssuer, issuer);
  assert.equal(built.amount, "1.2500000");
  assert.equal(built.signed, false);
  assert.ok(built.transactionHash.length > 0);
  assert.ok(built.envelopeXdr.length > 0);
  assert.match(built.envelopeXdr, /^[A-Za-z0-9+/]+=*$/u);
});
