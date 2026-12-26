import { AuthorizedEnvelope } from "./secure-signing-boundary";
export type CustodyProviderDescriptor = {
  providerId: string; mode: "HSM" | "MPC" | "EXTERNAL_WALLET"; environment: "TESTNET";
  keyMaterialBoundary: "EXTERNAL_TO_AION_API"; supportsPolicyBoundSigning: boolean; supportsIdempotency: boolean;
};
/** Provider port only. No vendor SDK, credentials or signing implementation is included. */
export interface CustodySigningProvider {
  describe(): Promise<CustodyProviderDescriptor>;
  signAuthorizedTestnetEnvelope(input: {
    requestId: string; envelopeXdr: string; authorization: AuthorizedEnvelope;
    expectedTransactionHash: string; idempotencyKey: string;
  }): Promise<{ signedEnvelopeReference: string; providerRequestId: string; signedAt: string; signatureFingerprint: string }>;
}
export interface SignedEnvelopeResolver { resolveSignedEnvelope(reference: string): Promise<string>; }
export interface SignedEnvelopeVerifier {
  verifySignedEnvelope(input: { signedEnvelopeXdr: string; authorization: AuthorizedEnvelope; expectedTransactionHash: string }):
    Promise<{ verified: true; transactionHash: string; signerPublicKey: string } | { verified: false; code: string }>;
}
