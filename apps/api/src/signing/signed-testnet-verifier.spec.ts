import assert from "node:assert/strict";
import test from "node:test";
import { Account, Asset, BASE_FEE, Keypair, Memo, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { SignedTestnetExpectation, verifySignedStellarTestnetXdr } from "./signed-testnet-verifier";

const sourceKey = Keypair.random();
const destination = Keypair.random().publicKey();
const other = Keypair.random();
const nowMs = Date.now();
const now = new Date(nowMs).toISOString();
const expectation: SignedTestnetExpectation = { network: "stellar-testnet", source: sourceKey.publicKey(), destination,
  amount: "2.5000000", assetCode: "XLM", expiresAt: new Date(nowMs + 300_000).toISOString() };

function buildSigned(options: { sourceKey?: Keypair; destination?: string; amount?: string; fee?: string; signWith?: Keypair[];
  timeout?: number; memo?: boolean; opSource?: string; native?: boolean } = {}): string {
  const kp = options.sourceKey ?? sourceKey;
  const builder = new TransactionBuilder(new Account(kp.publicKey(), "100"), { fee: options.fee ?? BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.payment({ ...(options.opSource ? { source: options.opSource } : {}),
      destination: options.destination ?? destination, asset: options.native === false ? new Asset("USDC", other.publicKey()) : Asset.native(),
      amount: options.amount ?? "2.5000000" }));
  if (options.memo) builder.addMemo(Memo.text("unexpected-memo"));
  const tx = builder.setTimeout(options.timeout ?? 120).build();
  for (const signer of options.signWith ?? [kp]) tx.sign(signer);
  return tx.toXdr();
}
function verify(xdr: string) { return verifySignedStellarTestnetXdr(xdr, expectation, now); }

test("accepts a wallet-signed envelope matching authorization", () => {
  const result = verify(buildSigned());
  assert.equal(result.verified, true);
  if (result.verified) { assert.equal(result.code, "SIGNED_XDR_MATCHES_AUTHORIZATION"); assert.equal(result.signerPublicKey, sourceKey.publicKey());
    assert.match(result.transactionHash, /^[0-9a-f]{64}$/u); assert.equal(result.feeStroops, BASE_FEE); }
});
test("rejects unsigned envelopes and signatures from the wrong key", () => {
  assert.equal(verify(buildSigned({ signWith: [] })).code, "SIGNATURE_MISSING");
  assert.equal(verify(buildSigned({ signWith: [other] })).code, "SIGNATURE_INVALID");
});
test("rejects substituted payment details", () => {
  assert.equal(verify(buildSigned({ destination: other.publicKey() })).code, "DESTINATION_MISMATCH");
  assert.equal(verify(buildSigned({ amount: "2.5000001" })).code, "AMOUNT_MISMATCH");
  assert.equal(verify(buildSigned({ opSource: other.publicKey() })).code, "OPERATION_SOURCE_MISMATCH");
  assert.equal(verify(buildSigned({ native: false })).code, "ASSET_MISMATCH");
});
test("rejects excess fees, memos and envelopes outliving authorization", () => {
  assert.equal(verify(buildSigned({ fee: "100001" })).code, "FEE_LIMIT_EXCEEDED");
  assert.equal(verify(buildSigned({ memo: true })).code, "MEMO_NOT_ALLOWED");
  assert.equal(verify(buildSigned({ timeout: 600 })).code, "TIMEBOUND_INVALID");
});
test("rejects unsupported networks and malformed XDR", () => {
  assert.equal(verifySignedStellarTestnetXdr(buildSigned(), { ...expectation, network: "stellar-mainnet" as "stellar-testnet" }, now).code, "INVALID_XDR");
  assert.equal(verify("not-xdr").code, "INVALID_XDR"); assert.equal(verify("").code, "INVALID_XDR");
});
