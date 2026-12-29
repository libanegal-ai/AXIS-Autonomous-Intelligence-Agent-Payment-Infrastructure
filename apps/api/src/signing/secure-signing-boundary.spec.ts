import assert from "node:assert/strict";
import test from "node:test";
import { evaluateSecureSigningRequest, hashEnvelopeXdr, SigningContext, AuthorizedEnvelope } from "./secure-signing-boundary";

const xdr = "AAAAAgAAAAA-test-only-unsigned-envelope";
const authorization: AuthorizedEnvelope = {
  authorizationId: "auth-test-001",
  organizationId: "org-test-001",
  walletId: "wallet-test-001",
  network: "stellar-testnet",
  source: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  destination: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  assetCode: "USDC",
  assetIssuer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  amount: "1.2500000",
  maxFeeStroops: "10000",
  envelopeSha256: hashEnvelopeXdr(xdr),
  idempotencyKey: "payment-idem-test-001",
  policyVersion: "policy-v1",
  approvalReceiptReference: "approval-receipt-test-001",
  expiresAt: "2030-01-01T00:00:00.000Z",
};
const context: SigningContext = {
  authorizationStatus: "AUTHORIZED",
  organizationFrozen: false,
  walletStatus: "ACTIVE",
  alreadySignedOrSubmitted: false,
  now: "2029-01-01T00:00:00.000Z",
};

test("allows only an unexpired, authorized Testnet envelope bound by SHA-256", () => {
  assert.deepEqual(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, context), {
    allowed: true,
    code: "ENVELOPE_BOUND_TO_AUTHORIZATION",
    envelopeSha256: hashEnvelopeXdr(xdr),
  });
});

test("rejects envelope substitution", () => {
  assert.deepEqual(evaluateSecureSigningRequest({ envelopeXdr: xdr + "-tampered", authorization }, context), {
    allowed: false,
    code: "ENVELOPE_DIGEST_MISMATCH",
  });
});

test("rejects mainnet authorization", () => {
  assert.deepEqual(evaluateSecureSigningRequest({
    envelopeXdr: xdr, authorization: { ...authorization, network: "stellar-mainnet" as "stellar-testnet" },
  }, context), { allowed: false, code: "INVALID_REQUEST" });
});

test("fails closed for pending approval, freeze, inactive wallet, expiry and replay", () => {
  assert.equal(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, { ...context, authorizationStatus: "PENDING_APPROVAL" }).code, "AUTHORIZATION_NOT_ACTIVE");
  assert.equal(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, { ...context, organizationFrozen: true }).code, "ORGANIZATION_FROZEN");
  assert.equal(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, { ...context, walletStatus: "FROZEN" }).code, "WALLET_NOT_ACTIVE");
  assert.equal(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, { ...context, now: "2030-01-01T00:00:00.000Z" }).code, "AUTHORIZATION_EXPIRED");
  assert.equal(evaluateSecureSigningRequest({ envelopeXdr: xdr, authorization }, { ...context, alreadySignedOrSubmitted: true }).code, "DUPLICATE_EXECUTION");
});
