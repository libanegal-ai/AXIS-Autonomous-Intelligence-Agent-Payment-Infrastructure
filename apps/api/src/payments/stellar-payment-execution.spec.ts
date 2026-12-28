import test from "node:test";
import assert from "node:assert/strict";
import { Account, Asset, Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { BadRequestException } from "@nestjs/common";
import { validateSignedPaymentXdr } from "./stellar-payment-execution";

function signedPayment(amount = "2.5", fee = "100") {
  const source = Keypair.random();
  const recipient = Keypair.random();
  const transaction = new TransactionBuilder(new Account(source.publicKey(), "1"), {
    fee,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({ destination: recipient.publicKey(), asset: Asset.native(), amount }))
    .setTimeout(180)
    .build();
  transaction.sign(source);
  return { source, recipient, transaction, xdr: transaction.toXdr() };
}

test("accepts a signed native-XLM Testnet transaction matching the approved intent", () => {
  const fixture = signedPayment();
  const result = validateSignedPaymentXdr(fixture.xdr, {
    source: fixture.source.publicKey(),
    recipient: fixture.recipient.publicKey(),
    amount: "2.5000000",
    assetId: "native",
    memo: null,
  });
  assert.equal(result.source, fixture.source.publicKey());
  assert.equal(result.transactionHash, Buffer.from(fixture.transaction.hash()).toString("hex"));
});

test("rejects a transaction signed by a different wallet", () => {
  const fixture = signedPayment();
  assert.throws(() => validateSignedPaymentXdr(fixture.xdr, {
    source: Keypair.random().publicKey(),
    recipient: fixture.recipient.publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }), BadRequestException);
});

test("rejects an invalid signature even when the claimed source wallet matches", () => {
  const fixture = signedPayment();
  const unsigned = new TransactionBuilder(new Account(fixture.source.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({ destination: fixture.recipient.publicKey(), asset: Asset.native(), amount: "2.5" }))
    .setTimeout(180)
    .build();
  unsigned.sign(Keypair.random());
  assert.throws(() => validateSignedPaymentXdr(unsigned.toXdr(), {
    source: fixture.source.publicKey(),
    recipient: fixture.recipient.publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }), BadRequestException);
});

test("rejects recipient or amount changes from the approved intent", () => {
  const fixture = signedPayment();
  assert.throws(() => validateSignedPaymentXdr(fixture.xdr, {
    source: fixture.source.publicKey(),
    recipient: Keypair.random().publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }), BadRequestException);
  assert.throws(() => validateSignedPaymentXdr(fixture.xdr, {
    source: fixture.source.publicKey(),
    recipient: fixture.recipient.publicKey(),
    amount: "2.6",
    assetId: "native",
    memo: null,
  }), BadRequestException);
});

test("rejects unsigned envelopes and fees above the configured ceiling", () => {
  const unsigned = signedPayment();
  const unsignedTx = new TransactionBuilder(new Account(unsigned.source.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({ destination: unsigned.recipient.publicKey(), asset: Asset.native(), amount: "2.5" }))
    .setTimeout(180)
    .build();
  assert.throws(() => validateSignedPaymentXdr(unsignedTx.toXdr(), {
    source: unsigned.source.publicKey(),
    recipient: unsigned.recipient.publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }), BadRequestException);

  const highFee = signedPayment("2.5", "10001");
  assert.throws(() => validateSignedPaymentXdr(highFee.xdr, {
    source: highFee.source.publicKey(),
    recipient: highFee.recipient.publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }), BadRequestException);
});

test("rejects malformed XDR and a network mismatch", () => {
  assert.throws(() => validateSignedPaymentXdr("not-xdr", {
    source: Keypair.random().publicKey(),
    recipient: Keypair.random().publicKey(),
    amount: "1",
    assetId: "native",
    memo: null,
  }), BadRequestException);

  const fixture = signedPayment();
  assert.throws(() => validateSignedPaymentXdr(fixture.xdr, {
    source: fixture.source.publicKey(),
    recipient: fixture.recipient.publicKey(),
    amount: "2.5",
    assetId: "native",
    memo: null,
  }, Math.floor(Date.now() / 1000) + 500), BadRequestException);
});
