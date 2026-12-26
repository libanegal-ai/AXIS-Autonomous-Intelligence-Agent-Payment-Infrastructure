export type StellarNetwork = "stellar-testnet" | "stellar-mainnet";
export type StellarPaymentStatus =
  | "CREATED"
  | "AUTHORIZED"
  | "AWAITING_SIGNATURE"
  | "SIGNED"
  | "SUBMITTED"
  | "CONFIRMED"
  | "FAILED"
  | "REJECTED"
  | "EXPIRED";

export type StellarAsset = {
  code: string;
  issuer: string;
};

export type StellarPaymentIntent = {
  paymentId: string;
  organizationId: string;
  walletId: string;
  network: StellarNetwork;
  asset: StellarAsset;
  amount: string;
  destination: string;
  memo?: string;
  idempotencyKey: string;
  authorizationId: string;
};

export type StellarSubmission = {
  network: StellarNetwork;
  transactionHash: string;
  submittedAt: string;
};

export type StellarTransactionEvidence = {
  network: StellarNetwork;
  transactionHash: string;
  successful: boolean;
  ledgerSequence: number;
  ledgerClosedAt: string;
  source: string;
  destination: string;
  asset: StellarAsset;
  amount: string;
};

export type StellarVerification =
  | { verified: true; code: "PAYMENT_CONFIRMED"; ledgerSequence: number }
  | {
      verified: false;
      code:
        | "NETWORK_MISMATCH"
        | "HASH_MISMATCH"
        | "TRANSACTION_FAILED"
        | "LEDGER_NOT_FINAL"
        | "SOURCE_MISMATCH"
        | "DESTINATION_MISMATCH"
        | "ASSET_MISMATCH"
        | "AMOUNT_MISMATCH"
        | "INVALID_EVIDENCE";
    };

/** Exact decimal validation; Stellar payment amounts support at most 7 fractional digits. */
export function isValidStellarAmount(amount: string): boolean {
  if (!/^(0|[1-9][0-9]*)(\.[0-9]{1,7})?$/u.test(amount)) return false;
  return /[1-9]/u.test(amount);
}

export function validateStellarPaymentIntent(
  intent: StellarPaymentIntent,
): { valid: true } | { valid: false; code: "INVALID_PAYMENT_INTENT" } {
  if (
    !intent.paymentId ||
    !intent.organizationId ||
    !intent.walletId ||
    !intent.authorizationId ||
    !intent.idempotencyKey ||
    intent.idempotencyKey.length < 12 ||
    intent.idempotencyKey.length > 128 ||
    !["stellar-testnet", "stellar-mainnet"].includes(intent.network) ||
    !/^[A-Z0-9]{1,12}$/u.test(intent.asset.code) ||
    !intent.asset.issuer ||
    !isValidStellarAmount(intent.amount) ||
    !intent.destination
  ) {
    return { valid: false, code: "INVALID_PAYMENT_INTENT" };
  }
  return { valid: true };
}

const TRANSITIONS: Record<StellarPaymentStatus, readonly StellarPaymentStatus[]> = {
  CREATED: ["AUTHORIZED", "REJECTED", "EXPIRED"],
  AUTHORIZED: ["AWAITING_SIGNATURE", "REJECTED", "EXPIRED"],
  AWAITING_SIGNATURE: ["SIGNED", "REJECTED", "EXPIRED"],
  SIGNED: ["SUBMITTED", "FAILED"],
  SUBMITTED: ["CONFIRMED", "FAILED"],
  CONFIRMED: [],
  FAILED: [],
  REJECTED: [],
  EXPIRED: [],
};

/** Explicit lifecycle transition guard; terminal states cannot be reopened. */
export function canTransitionPayment(
  current: StellarPaymentStatus,
  next: StellarPaymentStatus,
): boolean {
  return TRANSITIONS[current].includes(next);
}

/** Verify independently retrieved ledger evidence against the authorized intent. */
export function verifyStellarPayment(
  intent: StellarPaymentIntent,
  submission: StellarSubmission,
  evidence: StellarTransactionEvidence,
): StellarVerification {
  if (
    !Number.isSafeInteger(evidence.ledgerSequence) ||
    evidence.ledgerSequence <= 0 ||
    !Number.isFinite(Date.parse(evidence.ledgerClosedAt)) ||
    !evidence.transactionHash ||
    !evidence.source ||
    !evidence.destination ||
    !evidence.asset.code ||
    !evidence.asset.issuer ||
    !evidence.amount
  ) return { verified: false, code: "INVALID_EVIDENCE" };

  if (submission.network !== intent.network || evidence.network !== intent.network)
    return { verified: false, code: "NETWORK_MISMATCH" };
  if (evidence.transactionHash !== submission.transactionHash)
    return { verified: false, code: "HASH_MISMATCH" };
  if (!evidence.successful)
    return { verified: false, code: "TRANSACTION_FAILED" };
  if (evidence.ledgerSequence <= 0)
    return { verified: false, code: "LEDGER_NOT_FINAL" };
  if (evidence.source !== intent.walletId)
    return { verified: false, code: "SOURCE_MISMATCH" };
  if (evidence.destination !== intent.destination)
    return { verified: false, code: "DESTINATION_MISMATCH" };
  if (
    evidence.asset.code !== intent.asset.code ||
    evidence.asset.issuer !== intent.asset.issuer
  ) return { verified: false, code: "ASSET_MISMATCH" };
  if (evidence.amount !== intent.amount)
    return { verified: false, code: "AMOUNT_MISMATCH" };

  return { verified: true, code: "PAYMENT_CONFIRMED", ledgerSequence: evidence.ledgerSequence };
}

/**
 * Adapter contract only. A production implementation must use a maintained Stellar SDK,
 * authenticated network configuration, bounded retries and independently sourced ledger data.
 * It must never accept unsigned agent payloads or hold signing secrets in the API process.
 */
export interface StellarPaymentAdapter {
  submitSignedTransaction(input: {
    network: StellarNetwork;
    signedEnvelopeReference: string;
    idempotencyKey: string;
  }): Promise<StellarSubmission>;
  getTransactionEvidence(input: {
    network: StellarNetwork;
    transactionHash: string;
  }): Promise<StellarTransactionEvidence | null>;
}
