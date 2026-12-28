import { FeeBumpTransaction, Keypair, Networks, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { BadRequestException } from "@nestjs/common";

export type ApprovedStellarPayment = {
  source: string;
  recipient: string;
  amount: string;
  assetId: string;
  memo: string | null;
};

export type ValidatedSignedPayment = {
  transactionHash: string;
  source: string;
};

const MAX_SIGNED_XDR_LENGTH = 64 * 1024;
const MAX_FEE_STROOPS = 10_000;
const MAX_TIMEBOUND_SECONDS = 10 * 60;

function decimalUnits(value: string): bigint | null {
  if (typeof value !== "string" || !/^(?:0|[1-9][0-9]*)(?:\\.[0-9]{1,7})?$/u.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  if (whole === undefined) return null;
  return BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
}

/**
 * Validates a wallet-signed Stellar Testnet envelope against an approved
 * PaymentIntent. It never signs, submits, or broadcasts the transaction.
 */
export function validateSignedPaymentXdr(
  signedTxXdr: string,
  expected: ApprovedStellarPayment,
  nowSeconds = Math.floor(Date.now() / 1000),
): ValidatedSignedPayment {
  if (typeof signedTxXdr !== "string" || signedTxXdr.length === 0 || signedTxXdr.length > MAX_SIGNED_XDR_LENGTH) {
    throw new BadRequestException("A bounded signed Stellar transaction XDR is required.");
  }
  if (!StrKey.isValidEd25519PublicKey(expected.source)) {
    throw new BadRequestException("The linked wallet address is invalid.");
  }

  let parsed: ReturnType<typeof TransactionBuilder.fromXDR>;
  try {
    parsed = TransactionBuilder.fromXDR(signedTxXdr, Networks.TESTNET);
  } catch {
    throw new BadRequestException("Signed transaction XDR is invalid for Stellar Testnet.");
  }
  if (parsed instanceof FeeBumpTransaction || "innerTransaction" in parsed) {
    throw new BadRequestException("Fee-bump transactions are not permitted by the AION X Testnet payment flow.");
  }

  const transaction = parsed as unknown as {
    networkPassphrase: string;
    source: string;
    fee: string;
    timeBounds?: { minTime: string; maxTime: string } | null;
    memo: { type: string; value?: string };
    operations: Array<{
      type: string;
      destination?: string;
      amount?: string;
      asset?: { isNative?: () => boolean };
    }>;
    signatures: Array<{ signature: () => Parameters<ReturnType<typeof Keypair.fromPublicKey>["verify"]>[1] }>;
    hash: () => Uint8Array;
  };

  if (transaction.networkPassphrase !== Networks.TESTNET) {
    throw new BadRequestException("Transaction network does not match Stellar Testnet.");
  }
  if (transaction.source !== expected.source) {
    throw new BadRequestException("Transaction source does not match the authenticated linked wallet.");
  }
  if (!/^\d+$/u.test(transaction.fee) || Number(transaction.fee) > MAX_FEE_STROOPS) {
    throw new BadRequestException("Transaction fee exceeds the AION X Testnet fee ceiling.");
  }

  const bounds = transaction.timeBounds;
  if (!bounds || !/^\d+$/u.test(bounds.maxTime) || Number(bounds.maxTime) <= nowSeconds ||
      Number(bounds.maxTime) > nowSeconds + MAX_TIMEBOUND_SECONDS ||
      !/^\d+$/u.test(bounds.minTime) || (Number(bounds.minTime) > 0 && Number(bounds.minTime) > nowSeconds)) {
    throw new BadRequestException("Transaction time bounds are missing, expired, or exceed the permitted signing window.");
  }

  if (transaction.operations.length !== 1) {
    throw new BadRequestException("Exactly one payment operation is permitted.");
  }
  const operation = transaction.operations[0];
  if (
    operation?.type !== "payment" ||
    operation.destination !== expected.recipient ||
    decimalUnits(operation.amount ?? "") === null ||\n    decimalUnits(operation.amount ?? "") !== decimalUnits(expected.amount) ||
    operation.asset?.isNative?.() !== (expected.assetId === "native")
  ) {
    throw new BadRequestException("Signed transaction operation does not match the approved payment intent.");
  }
  if (expected.assetId !== "native") {
    throw new BadRequestException("Only native XLM payments are enabled for this Testnet execution path.");
  }

  const memoType = transaction.memo?.type;
  const memoValue = transaction.memo?.value;
  if (expected.memo === null) {
    if (memoType !== "none") throw new BadRequestException("Transaction memo does not match the approved payment intent.");
  } else if (memoType !== "text" || memoValue !== expected.memo) {
    throw new BadRequestException("Transaction memo does not match the approved payment intent.");
  }

  const signer = Keypair.fromPublicKey(expected.source);
  const hasValidWalletSignature = transaction.signatures.some((signature) => {
    try {
      return signer.verify(transaction.hash(), signature.signature());
    } catch {
      return false;
    }
  });
  if (!hasValidWalletSignature) {
    throw new BadRequestException("The linked wallet's cryptographic transaction signature is missing or invalid.");
  }

  return {
    transactionHash: Buffer.from(transaction.hash()).toString("hex"),
    source: transaction.source,
  };
}
