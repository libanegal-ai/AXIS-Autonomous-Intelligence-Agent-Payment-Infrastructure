import { Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import { isValidStellarAmount } from "../stellar/stellar-payment-boundary";
import { AuthorizedEnvelope } from "./secure-signing-boundary";

export type XdrVerification =
  | {
      verified: true;
      code: "XDR_MATCHES_AUTHORIZATION";
      transactionHash: string;
      feeStroops: string;
      sequence: string;
      maxTime: string;
    }
  | {
      verified: false;
      code:
        | "INVALID_XDR"
        | "FEE_BUMP_NOT_ALLOWED"
        | "NETWORK_MISMATCH"
        | "SOURCE_MISMATCH"
        | "OPERATION_COUNT_MISMATCH"
        | "OPERATION_NOT_PAYMENT"
        | "DESTINATION_MISMATCH"
        | "ASSET_MISMATCH"
        | "AMOUNT_MISMATCH"
        | "FEE_LIMIT_EXCEEDED"
        | "TIMEBOUND_INVALID"
        | "MEMO_NOT_ALLOWED"
        | "UNEXPECTED_SIGNATURES"
        | "SEQUENCE_INVALID";
    };

type PaymentOperationView = {
  type?: string;
  destination?: string;
  asset?: { getCode?: () => string; getIssuer?: () => string | undefined };
  amount?: string;
  source?: string;
};

type TransactionView = {
  networkPassphrase: string;
  source: string;
  fee: string;
  sequence: string;
  timeBounds?: { minTime: string; maxTime: string };
  memo?: { type?: string };
  signatures: unknown[];
  operations: PaymentOperationView[];
  hash: () => Uint8Array;
};

/**
 * Runs inside the isolated signer boundary immediately before key access.
 * It parses the exact XDR with the pinned Stellar SDK and rejects anything outside
 * the single classic payment operation supported by the initial AION X Testnet policy.
 */
export function verifyStellarTestnetXdr(
  envelopeXdr: string,
  authorization: AuthorizedEnvelope,
  now: string,
): XdrVerification {
  try {
    if (!envelopeXdr || !authorization || authorization.network !== "stellar-testnet") {
      return { verified: false, code: "INVALID_XDR" };
    }

    const parsed = TransactionBuilder.fromXdr(envelopeXdr, Networks.TESTNET);
    if ("innerTransaction" in parsed) return { verified: false, code: "FEE_BUMP_NOT_ALLOWED" };
    const tx = parsed as unknown as TransactionView;

    if (tx.networkPassphrase !== Networks.TESTNET) return { verified: false, code: "NETWORK_MISMATCH" };
    if (tx.source !== authorization.source) return { verified: false, code: "SOURCE_MISMATCH" };
    if (tx.operations.length !== 1) return { verified: false, code: "OPERATION_COUNT_MISMATCH" };

    const operation = tx.operations[0];
    if (!operation || operation.type !== "payment") return { verified: false, code: "OPERATION_NOT_PAYMENT" };
    if (operation.destination !== authorization.destination) return { verified: false, code: "DESTINATION_MISMATCH" };
    if (
      !operation.asset?.getCode ||
      !operation.asset.getIssuer ||
      operation.asset.getCode() !== authorization.assetCode ||
      operation.asset.getIssuer() !== authorization.assetIssuer
    ) return { verified: false, code: "ASSET_MISMATCH" };
    if (!isValidStellarAmount(authorization.amount) || operation.amount !== authorization.amount) {
      return { verified: false, code: "AMOUNT_MISMATCH" };
    }

    if (!/^(0|[1-9][0-9]*)$/u.test(tx.fee) || BigInt(tx.fee) > BigInt(authorization.maxFeeStroops)) {
      return { verified: false, code: "FEE_LIMIT_EXCEEDED" };
    }

    const nowSeconds = Math.floor(Date.parse(now) / 1000);
    const expiresSeconds = Math.floor(Date.parse(authorization.expiresAt) / 1000);
    const bounds = tx.timeBounds;
    if (
      !Number.isSafeInteger(nowSeconds) ||
      !Number.isSafeInteger(expiresSeconds) ||
      !bounds ||
      !/^\d+$/u.test(bounds.maxTime) ||
      !/^\d+$/u.test(bounds.minTime) ||
      BigInt(bounds.maxTime) <= BigInt(nowSeconds) ||
      BigInt(bounds.maxTime) > BigInt(expiresSeconds) ||
      BigInt(bounds.minTime) > BigInt(bounds.maxTime)
    ) return { verified: false, code: "TIMEBOUND_INVALID" };

    if (tx.memo?.type !== "none") return { verified: false, code: "MEMO_NOT_ALLOWED" };
    if (tx.signatures.length !== 0) return { verified: false, code: "UNEXPECTED_SIGNATURES" };
    if (!/^\d+$/u.test(tx.sequence) || BigInt(tx.sequence) <= 0n) return { verified: false, code: "SEQUENCE_INVALID" };

    return {
      verified: true,
      code: "XDR_MATCHES_AUTHORIZATION",
      transactionHash: Buffer.from(tx.hash()).toString("hex"),
      feeStroops: tx.fee,
      sequence: tx.sequence,
      maxTime: bounds.maxTime,
    };
  } catch {
    return { verified: false, code: "INVALID_XDR" };
  }
}
