import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";

/** Upper bound the API accepts for a Testnet fee (0.01 XLM), independent of what the wallet suggests. */
export const MAX_SIGNED_TESTNET_FEE_STROOPS = 100_000n;

export type SignedTestnetExpectation = {
  network: "stellar-testnet";
  source: string;
  destination: string;
  amount: string;
  assetCode: "XLM";
  expiresAt: string;
};

export type SignedXdrVerification =
  | { verified: true; code: "SIGNED_XDR_MATCHES_AUTHORIZATION"; transactionHash: string; signerPublicKey: string; feeStroops: string; sequence: string }
  | { verified: false; code: "INVALID_XDR" | "FEE_BUMP_NOT_ALLOWED" | "NETWORK_MISMATCH" | "SOURCE_MISMATCH" | "OPERATION_COUNT_MISMATCH" | "OPERATION_NOT_PAYMENT" | "OPERATION_SOURCE_MISMATCH" | "DESTINATION_MISMATCH" | "ASSET_MISMATCH" | "AMOUNT_MISMATCH" | "FEE_LIMIT_EXCEEDED" | "TIMEBOUND_INVALID" | "MEMO_NOT_ALLOWED" | "SIGNATURE_MISSING" | "SIGNATURE_INVALID" | "SEQUENCE_INVALID" };

type SignedOperationView = { type?: string; source?: string; destination?: string; asset?: { isNative?: () => boolean }; amount?: string };
type SignedTransactionView = {
  networkPassphrase: string; source: string; fee: string; sequence: string;
  timeBounds?: { minTime: string; maxTime: string }; memo?: { type?: string };
  signatures: Array<{ signature?: unknown }>; operations: SignedOperationView[]; hash: () => Uint8Array;
};

function signatureBytes(value: unknown): Buffer | null {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (value && typeof value === "object" && "value" in value) {
    const inner = (value as { value: unknown }).value;
    if (Buffer.isBuffer(inner)) return inner;
    if (inner instanceof Uint8Array) return Buffer.from(inner);
    if (Array.isArray(inner)) return Buffer.from(inner);
  }
  return null;
}

/** Verify the exact wallet-signed XDR before the API submits it. The signing key remains in the wallet. */
export function verifySignedStellarTestnetXdr(
  envelopeXdr: string, expectation: SignedTestnetExpectation, now: string,
  maxFeeStroops: bigint = MAX_SIGNED_TESTNET_FEE_STROOPS,
): SignedXdrVerification {
  try {
    if (!envelopeXdr || !expectation || expectation.network !== "stellar-testnet") return { verified: false, code: "INVALID_XDR" };
    const parsed = TransactionBuilder.fromXdr(envelopeXdr, Networks.TESTNET);
    if (!parsed || typeof parsed !== "object" || "innerTransaction" in parsed) return { verified: false, code: "FEE_BUMP_NOT_ALLOWED" };
    const tx = parsed as unknown as SignedTransactionView;
    if (tx.networkPassphrase !== Networks.TESTNET) return { verified: false, code: "NETWORK_MISMATCH" };
    if (tx.source !== expectation.source) return { verified: false, code: "SOURCE_MISMATCH" };
    if (tx.operations.length !== 1) return { verified: false, code: "OPERATION_COUNT_MISMATCH" };
    const operation = tx.operations[0];
    if (!operation || operation.type !== "payment") return { verified: false, code: "OPERATION_NOT_PAYMENT" };
    if (operation.source !== undefined && operation.source !== expectation.source) return { verified: false, code: "OPERATION_SOURCE_MISMATCH" };
    if (operation.destination !== expectation.destination) return { verified: false, code: "DESTINATION_MISMATCH" };
    if (expectation.assetCode !== "XLM" || operation.asset?.isNative?.() !== true) return { verified: false, code: "ASSET_MISMATCH" };
    if (operation.amount !== expectation.amount) return { verified: false, code: "AMOUNT_MISMATCH" };
    if (!/^(0|[1-9][0-9]*)$/u.test(tx.fee) || BigInt(tx.fee) > maxFeeStroops) return { verified: false, code: "FEE_LIMIT_EXCEEDED" };
    const nowSeconds = Math.floor(Date.parse(now) / 1000);
    const expiresSeconds = Math.floor(Date.parse(expectation.expiresAt) / 1000);
    const bounds = tx.timeBounds;
    if (!Number.isSafeInteger(nowSeconds) || !Number.isSafeInteger(expiresSeconds) || !bounds ||
      !/^\d+$/u.test(bounds.minTime) || !/^\d+$/u.test(bounds.maxTime) ||
      BigInt(bounds.maxTime) <= BigInt(nowSeconds) || BigInt(bounds.maxTime) > BigInt(expiresSeconds) ||
      BigInt(bounds.minTime) > BigInt(bounds.maxTime)) return { verified: false, code: "TIMEBOUND_INVALID" };
    if (tx.memo?.type !== "none") return { verified: false, code: "MEMO_NOT_ALLOWED" };
    if (!/^\d+$/u.test(tx.sequence) || BigInt(tx.sequence) <= 0n) return { verified: false, code: "SEQUENCE_INVALID" };
    if (tx.signatures.length === 0) return { verified: false, code: "SIGNATURE_MISSING" };
    const transactionHash = Buffer.from(tx.hash());
    const signer = Keypair.fromPublicKey(expectation.source);
    const validSignature = tx.signatures.some((decorated) => {
      try {
        const buffer = signatureBytes(decorated?.signature);
        return buffer !== null && buffer.length > 0 && signer.verify(transactionHash, buffer);
      } catch { return false; }
    });
    if (!validSignature) return { verified: false, code: "SIGNATURE_INVALID" };
    return { verified: true, code: "SIGNED_XDR_MATCHES_AUTHORIZATION", transactionHash: transactionHash.toString("hex"),
      signerPublicKey: signer.publicKey(), feeStroops: tx.fee, sequence: tx.sequence };
  } catch { return { verified: false, code: "INVALID_XDR" }; }
}
