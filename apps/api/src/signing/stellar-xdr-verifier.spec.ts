import assert from "node:assert/strict";
import test from "node:test";
import { Account, Asset, Keypair, Networks, Operation, TransactionBuilder, BASE_FEE } from "@stellar/stellar-sdk";
import { hashEnvelopeXdr, AuthorizedEnvelope } from "./secure-signing-boundary";
import { verifyStellarTestnetXdr } from "./stellar-xdr-verifier";

const source = Keypair.random().publicKey();
const destination = Keypair.random().publicKey();
const issuer = Keypair.random().publicKey();
const other = Keypair.random().publicKey();
const now = "2029-01-01T00:00:00.000Z";
const expiry = "2030-01-01T00:00:00.000Z";

const authorization: AuthorizedEnvelope = {
  authorizationId: "auth-phase7-test-001",
  organizationId: "org-phase7-test-001",
  walletId: "wallet-phase7-test-001",
  network: "stellar-testnet",
  source,
  destination,
  assetCode: "USDC",
  assetIssuer: issuer,
  amount: "2.5000000",
  maxFeeStroops: "1000",
  envelopeSha256: "0".repeat(64),
  idempotencyKey: "phase7-idempotency-001",
  policyVersion: "policy-v1",
  approvalReceiptReference: "approval-receipt-001",
  expiresAt: expiry,
};

function buildXdr(options: {
  source?: string;
  destination?: string;
  issuer?: string;
  amount?: string;
  fee?: string;
  operationCount?: number;
  memo?: boolean;
} = {}): string {
  const sourceId = options.source ?? source;
  const account = new Account(sourceId, "100");
  const builder = new TransactionBuilder(account, {
    fee: options.fee ?? BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  });
  for (let i = 0; i < (options.operationCount ?? 1); i++) {
    builder.addOperation(Operation.payment({
      destination: options.destination ?? destination,
      asset: new Asset("USDC", options.issuer ?? issuer),
      amount: options.amount ?? "2.5000000",
    }));
  }
  if (options.memo) {
    const { Memo } = require("@stellar/stellar-sdk") as typeof import("@stellar/stellar-sdk");
    builder.addMemo(Memo.text("unexpected-memo"));
  }
  return builder.setTimeout(300).build().toXdr();
}

function verify(xdr: string, auth = authorization) {
  return verifyStellarTestnetXdr(xdr, { ...auth, envelopeSha256: hashEnvelopeXdr(xdr) }, now);
}

test("independently parses and accepts the exact authorized unsigned payment", () => {
  const result = verify(buildXdr());
  assert.equal(result.verified, true);
  if (result.verified) {
    assert.equal(result.code, "XDR_MATCHES_AUTHORIZATION");
    assert.equal(result.feeStroops, BASE_FEE);
  }
});

test("rejects a substituted source, destination, issuer or amount", () => {
  assert.equal(verify(buildXdr({ source: other })).code, "SOURCE_MISMATCH");
  assert.equal(verify(buildXdr({ destination: other })).code, "DESTINATION_MISMATCH");
  assert.equal(verify(buildXdr({ issuer: other })).code, "ASSET_MISMATCH");
  assert.equal(verify(buildXdr({ amount: "2.5000001" })).code, "AMOUNT_MISMATCH");
});

test("rejects excess fees, multiple operations and unapproved memos", () => {
  assert.equal(verify(buildXdr({ fee: "1001" })).code, "FEE_LIMIT_EXCEEDED");
  assert.equal(verify(buildXdr({ operationCount: 2 })).code, "OPERATION_COUNT_MISMATCH");
  assert.equal(verify(buildXdr({ memo: true })).code, "MEMO_NOT_ALLOWED");
});

test("rejects a signed envelope and malformed XDR", () => {
  const unsigned = TransactionBuilder.fromXdr(buildXdr(), Networks.TESTNET);
  assert.ok("sign" in unsigned);
  const signed = unsigned as import("@stellar/stellar-sdk").Transaction;
  signed.sign(Keypair.random());
  assert.equal(verify(signed.toXdr()).code, "UNEXPECTED_SIGNATURES");
  assert.equal(verify("not-base64-xdr").code, "INVALID_XDR");
});

test("rejects an authorization for a non-Testnet network", () => {
  assert.equal(
    verifyStellarTestnetXdr(buildXdr(), { ...authorization, network: "stellar-mainnet" as "stellar-testnet" }, now).code,
    "INVALID_XDR",
  );
});
