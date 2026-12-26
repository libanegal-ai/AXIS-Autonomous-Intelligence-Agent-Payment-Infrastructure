import { AuthorizedEnvelope } from "./secure-signing-boundary";

/** Capability metadata returned by an operator-configured custody adapter. */
export type CustodyProviderDescriptor = {
  providerId: string;
  mode: "HSM" | "MPC" | "EXTERNAL_WALLET";
  environment: "TESTNET";
  keyMaterialBoundary: "EXTERNAL_TO_AION_API";
  supportsPolicyBoundSigning: boolean;
  supportsIdempotency: boolean;
};

/**
 * Provider port only. Implementations must live behind an isolated service boundary.
 * This repository intentionally contains no vendor SDK, credentials or signing implementation.
 */
export interface CustodySigningProvider {
  describe(): Promise<CustodyProviderDescriptor>;
  signAuthorizedTestnetEnvelope(input: {
    requestId: string;
    envelopeXdr: string;
    authorization: AuthorizedEnvelope;
    expectedTransactionHash: string;
    idempotencyKey: string;
  }): Promise<{
    signedEnvelopeReference: string;
    providerRequestId: string;
    signedAt: string;
    signatureFingerprint: string;
  }>;
}

/** Retrieves signed XDR by opaque reference; never returns secret key material. */
export interface SignedEnvelopeResolver {
  resolveSignedEnvelope(reference: string): Promise<string>;
}

/** Implemented by an isolated verifier, not by the AI orchestration layer. */
export interface SignedEnvelopeVerifier {
  verifySignedEnvelope(input: {
    signedEnvelopeXdr: string;
    authorization: AuthorizedEnvelope;
    expectedTransactionHash: string;
  }): Promise<
    | { verified: true; transactionHash: string; signerPublicKey: string }
    | { verified: false; code: string }
  >;
}
