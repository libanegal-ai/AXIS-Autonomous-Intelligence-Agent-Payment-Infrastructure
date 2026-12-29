export type WalletNetwork = "stellar-testnet" | "stellar-mainnet" | (string & {});
export type CustodyStrategy = "EXTERNAL" | "MPC" | "HSM" | "SMART_ACCOUNT" | "UNDECIDED";
export type WalletDescriptor = { walletId: string; organizationId: string; network: WalletNetwork; address: string; custodyStrategy: CustodyStrategy; status: "PENDING" | "ACTIVE" | "FROZEN" | "CLOSED"; keyReference?: string };
export type AuthorizedSigningCommand = { authorizationId: string; organizationId: string; walletId: string; network: WalletNetwork; assetCode: string; amount: string; recipient: string; transactionDigest: string; idempotencyKey: string; expiresAt: string; policyVersion: string };
export type SigningGateContext = { authorizationStatus: "AUTHORIZED" | "PENDING_APPROVAL" | "REJECTED" | "EXECUTED" | "CANCELLED" | "EXPIRED"; organizationFrozen: boolean; walletStatus: WalletDescriptor["status"]; now: string; expectedTransactionDigest: string; alreadySignedOrSubmitted: boolean };
export type SigningGateDecision = { allowed: true; code: "SIGNING_GATE_PASSED" } | { allowed: false; code: "AUTHORIZATION_NOT_ACTIVE" | "ORGANIZATION_FROZEN" | "WALLET_NOT_ACTIVE" | "AUTHORIZATION_EXPIRED" | "TRANSACTION_DIGEST_MISMATCH" | "DUPLICATE_EXECUTION" | "INVALID_SIGNING_CONTEXT" };
const SHA256_HEX = /^[a-f0-9]{64}$/u;
const IDEMPOTENCY = /^[A-Za-z0-9:_-]{12,128}$/u;
/** Last-mile fail-closed gate. Context must come from trusted server records, never an agent request. */
export function evaluateSigningGate(command: AuthorizedSigningCommand, context: SigningGateContext): SigningGateDecision {
  const now = Date.parse(context.now); const expiresAt = Date.parse(command.expiresAt);
  if (!command.authorizationId || !command.organizationId || !command.walletId || !command.network || !command.assetCode || !command.recipient || !IDEMPOTENCY.test(command.idempotencyKey) || !SHA256_HEX.test(command.transactionDigest) || !SHA256_HEX.test(context.expectedTransactionDigest) || !command.policyVersion || !Number.isFinite(now) || !Number.isFinite(expiresAt)) return { allowed: false, code: "INVALID_SIGNING_CONTEXT" };
  if (context.authorizationStatus !== "AUTHORIZED") return { allowed: false, code: "AUTHORIZATION_NOT_ACTIVE" };
  if (context.organizationFrozen) return { allowed: false, code: "ORGANIZATION_FROZEN" };
  if (context.walletStatus !== "ACTIVE") return { allowed: false, code: "WALLET_NOT_ACTIVE" };
  if (now >= expiresAt) return { allowed: false, code: "AUTHORIZATION_EXPIRED" };
  if (command.transactionDigest !== context.expectedTransactionDigest) return { allowed: false, code: "TRANSACTION_DIGEST_MISMATCH" };
  if (context.alreadySignedOrSubmitted) return { allowed: false, code: "DUPLICATE_EXECUTION" };
  return { allowed: true, code: "SIGNING_GATE_PASSED" };
}
/** Provider-neutral lookup. Implementations must not expose key material. */
export interface WalletProvider { getWallet(walletId: string, organizationId: string): Promise<WalletDescriptor | null>; }
/** Deliberately unimplemented: production signing belongs in a hardened isolated HSM/MPC service. */
export interface SigningProvider { signAuthorizedTransaction(command: AuthorizedSigningCommand): Promise<{ signedPayloadReference: string; signatureFingerprint: string; signedAt: string }>; }
