import assert from "node:assert/strict";
import test from "node:test";
import {
  canTransitionPayment,
  isValidStellarAmount,
  StellarPaymentIntent,
  StellarSubmission,
  StellarTransactionEvidence,
  validateStellarPaymentIntent,
  verifyStellarPayment,
} from "./stellar-payment-boundary";

const intent: StellarPaymentIntent = {
  paymentId: "pay-001",
  organizationId: "org-001",
  walletId: "G_SOURCE_ACCOUNT",
  network: "stellar-testnet",
  asset: { code: "USDC", issuer: "G_USDC_ISSUER" },
  amount: "12.5000000",
  destination: "G_DESTINATION_ACCOUNT",
  idempotencyKey: "payment-request-0001",
  authorizationId: "auth-001",
};
const submission: StellarSubmission = {
  network: "stellar-testnet",
  transactionHash: "tx-hash-001",
  submittedAt: "2026-12-26T10:00:00.000Z",
};
const evidence: StellarTransactionEvidence = {
  network: "stellar-testnet",
  transactionHash: "tx-hash-001",
  successful: true,
  ledgerSequence: 12345,
  ledgerClosedAt: "2026-12-26T10:00:05.000Z",
  source: "G_SOURCE_ACCOUNT",
  destination: "G_DESTINATION_ACCOUNT",
  asset: { code: "USDC", issuer: "G_USDC_ISSUER" },
  amount: "12.5000000",
};

test("accepts exact positive decimal amounts with up to seven places", () => {
  assert.equal(isValidStellarAmount("1"), true);
  assert.equal(isValidStellarAmount("0.0000001"), true);
  assert.equal(isValidStellarAmount("12.5000000"), true);
});
test("rejects zero, negatives, exponent notation and excess precision", () => {
  for (const value of ["0", "0.0000000", "-1", "1e3", "1.12345678", "01.2", "1."]) {
    assert.equal(isValidStellarAmount(value), false, value);
  }
});
test("validates a complete authorized payment intent shape", () => {
  assert.deepEqual(validateStellarPaymentIntent(intent), { valid: true });
  assert.deepEqual(validateStellarPaymentIntent({ ...intent, amount: "1.12345678" }), {
    valid: false,
    code: "INVALID_PAYMENT_INTENT",
  });
});
test("allows only declared forward lifecycle transitions", () => {
  assert.equal(canTransitionPayment("CREATED", "AUTHORIZED"), true);
  assert.equal(canTransitionPayment("SUBMITTED", "CONFIRMED"), true);
  assert.equal(canTransitionPayment("CONFIRMED", "SUBMITTED"), false);
  assert.equal(canTransitionPayment("FAILED", "CONFIRMED"), false);
});
test("confirms matching independent ledger evidence", () => {
  assert.deepEqual(verifyStellarPayment(intent, submission, evidence), {
    verified: true,
    code: "PAYMENT_CONFIRMED",
    ledgerSequence: 12345,
  });
});
test("rejects a transaction hash mismatch", () => {
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, transactionHash: "other" }).code,
    "HASH_MISMATCH",
  );
});
test("rejects network, destination, asset and amount mismatches", () => {
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, network: "stellar-mainnet" }).code,
    "NETWORK_MISMATCH",
  );
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, destination: "G_OTHER" }).code,
    "DESTINATION_MISMATCH",
  );
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, asset: { code: "USDC", issuer: "G_OTHER" } }).code,
    "ASSET_MISMATCH",
  );
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, amount: "12.5" }).code,
    "AMOUNT_MISMATCH",
  );
});
test("rejects failed or incomplete network evidence", () => {
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, successful: false }).code,
    "TRANSACTION_FAILED",
  );
  assert.equal(
    verifyStellarPayment(intent, submission, { ...evidence, ledgerSequence: 0 }).code,
    "INVALID_EVIDENCE",
  );
});
