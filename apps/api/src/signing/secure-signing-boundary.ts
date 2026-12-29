import { createHash } from "node:crypto";
import { isValidStellarAmount } from "../stellar/stellar-payment-boundary";

export type AuthorizedEnvelope = {
  authorizationId: string;
  organizationId: string;
  walletId: string;
  network: "stellar-testnet";
  source: string;
  destination: string;
  assetCode: string;
  assetIssuer: string;
  amount: string;
  maxFeeStroops: string;
  envelopeSha256: string;
  idempotencyKey: string;
  policyVersion: string;
  approvalReceiptReference: string;
  expiresAt: string;
};

export type SigningRequest = {
  envelopeXdr: string;
  authorization: AuthorizedEnvelope;
};

export type SigningContext = {
  authorizationStatus: "AUTHORIZED" | "PENDING_APPROVAL" | "REJECTED" | "EXECUTED" | "CANCELLED" | "EXPIRED";
  organizationFrozen: boolean;
  walletStatus: "ACTIVE" | "PENDING" | "FROZEN" | "CLOSED";
  alreadySignedOrSubmitted: boolean;
  now: string;
};

export type SigningDecision =
  | { allowed: true; code: "ENVELOPE_BOUND_TO_AUTHORIZATION"; envelopeSha256: string }
  | { allowed: false; code:
      | "INVALID_REQUEST"
      | "AUTHORIZATION_NOT_ACTIVE"
      | "ORGANIZATION_FROZEN"
      | "WALLET_NOT_ACTIVE"
      | "AUTHORIZATION_EXPIRED"
      | "ENVELOPE_DIGEST_MISMATCH"
      | "DUPLICATE_EXECUTION"
      | "APPROVAL_RECEIPT_REQUIRED" };

const HEX_256 = /^[a-f0-9]{64}$/u;
const IDEMPOTENCY = /^[A-Za-z0-9:_-]{12,128}$/u;
const PUBLIC_KEY = /^G[A-Z2-7]{55}$/u;
const STROOPS = /^(0|[1-9][0-9]*)$/u;

/** Hashes the exact base64 XDR string; it does not claim to validate the transaction semantics. */
export function hashEnvelopeXdr(envelopeXdr: string): string {
  return createHash("sha256").update(envelopeXdr, "utf8").digest("hex");
}

/**
 * Fail-closed API-side binding check. The isolated signer MUST additionally parse XDR with
 * the Stellar SDK and independently verify every operation/field before any signature.
 */
export function evaluateSecureSigningRequest(
  request: SigningRequest,
  context: SigningContext,
): SigningDecision {
  const a = request.authorization;
  const now = Date.parse(context.now);
  const expires = Date.parse(a.expiresAt);
  if (
    !request.envelopeXdr ||
    !a.authorizationId || !a.organizationId || !a.walletId ||
    a.network !== "stellar-testnet" ||
    !PUBLIC_KEY.test(a.source) || !PUBLIC_KEY.test(a.destination) ||
    !PUBLIC_KEY.test(a.assetIssuer) ||
    !/^[A-Z0-9]{1,12}$/u.test(a.assetCode) ||
    !isValidStellarAmount(a.amount) ||
    !STROOPS.test(a.maxFeeStroops) ||
    !HEX_256.test(a.envelopeSha256) ||
    !IDEMPOTENCY.test(a.idempotencyKey) ||
    !a.policyVersion ||
    !a.approvalReceiptReference ||
    !Number.isFinite(now) || !Number.isFinite(expires)
  ) return { allowed: false, code: "INVALID_REQUEST" };

  if (context.authorizationStatus !== "AUTHORIZED") return { allowed: false, code: "AUTHORIZATION_NOT_ACTIVE" };
  if (context.organizationFrozen) return { allowed: false, code: "ORGANIZATION_FROZEN" };
  if (context.walletStatus !== "ACTIVE") return { allowed: false, code: "WALLET_NOT_ACTIVE" };
  if (now >= expires) return { allowed: false, code: "AUTHORIZATION_EXPIRED" };
  if (context.alreadySignedOrSubmitted) return { allowed: false, code: "DUPLICATE_EXECUTION" };
  if (!a.approvalReceiptReference.trim()) return { allowed: false, code: "APPROVAL_RECEIPT_REQUIRED" };

  const actual = hashEnvelopeXdr(request.envelopeXdr);
  if (actual !== a.envelopeSha256) return { allowed: false, code: "ENVELOPE_DIGEST_MISMATCH" };
  return { allowed: true, code: "ENVELOPE_BOUND_TO_AUTHORIZATION", envelopeSha256: actual };
}

/** Contract only. No API-process signer or private-key implementation is provided in this phase. */
export interface IsolatedSignerProvider {
  signVerifiedTestnetEnvelope(input: {
    envelopeXdr: string;
    authorization: AuthorizedEnvelope;
    expectedEnvelopeSha256: string;
    requestId: string;
  }): Promise<{
    signedEnvelopeReference: string;
    signatureFingerprint: string;
    signedAt: string;
  }>;
}
