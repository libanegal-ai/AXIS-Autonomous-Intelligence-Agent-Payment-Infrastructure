import { AuthorizedEnvelope, SigningContext, evaluateSecureSigningRequest } from "./secure-signing-boundary";
import { verifyStellarTestnetXdr } from "./stellar-xdr-verifier";
import {
  CustodySigningProvider,
  SignedEnvelopeResolver,
  SignedEnvelopeVerifier,
} from "./custody-provider";

export type TestnetExecutionRequest = {
  requestId: string;
  unsignedEnvelopeXdr: string;
  authorization: AuthorizedEnvelope;
  context: SigningContext;
};

export type TestnetExecutionResult =
  | { executed: false; code: string }
  | {
      executed: true;
      code: "SIGNED_ENVELOPE_VERIFIED_AND_SUBMITTED";
      transactionHash: string;
      providerRequestId: string;
      submittedAt: string;
    };

export interface TestnetBroadcaster {
  submitSignedEnvelope(input: {
    signedEnvelopeXdr: string;
    transactionHash: string;
    idempotencyKey: string;
  }): Promise<{ transactionHash: string; submittedAt: string }>;
}

/**
 * Fail-closed orchestration. No concrete custody adapter, signed-XDR verifier or
 * broadcaster is shipped here. Production wiring must use isolated, independently
 * authenticated services and durable atomic idempotency outside this process.
 */
export class TestnetExecutionCoordinator {
  constructor(
    private readonly custody: CustodySigningProvider,
    private readonly resolver: SignedEnvelopeResolver,
    private readonly signedVerifier: SignedEnvelopeVerifier,
    private readonly broadcaster: TestnetBroadcaster,
  ) {}

  async execute(request: TestnetExecutionRequest): Promise<TestnetExecutionResult> {
    const gate = evaluateSecureSigningRequest(
      { envelopeXdr: request.unsignedEnvelopeXdr, authorization: request.authorization },
      request.context,
    );
    if (!gate.allowed) return { executed: false, code: gate.code };

    const unsigned = verifyStellarTestnetXdr(
      request.unsignedEnvelopeXdr,
      request.authorization,
      request.context.now,
    );
    if (!unsigned.verified) return { executed: false, code: unsigned.code };

    const descriptor = await this.custody.describe();
    if (
      descriptor.environment !== "TESTNET" ||
      descriptor.keyMaterialBoundary !== "EXTERNAL_TO_AION_API" ||
      !descriptor.supportsPolicyBoundSigning ||
      !descriptor.supportsIdempotency
    ) return { executed: false, code: "CUSTODY_PROVIDER_CAPABILITY_REJECTED" };

    const signed = await this.custody.signAuthorizedTestnetEnvelope({
      requestId: request.requestId,
      envelopeXdr: request.unsignedEnvelopeXdr,
      authorization: request.authorization,
      expectedTransactionHash: unsigned.transactionHash,
      idempotencyKey: request.authorization.idempotencyKey,
    });
    if (
      !signed.signedEnvelopeReference ||
      !signed.providerRequestId ||
      !signed.signatureFingerprint ||
      !Number.isFinite(Date.parse(signed.signedAt))
    ) return { executed: false, code: "INVALID_CUSTODY_RECEIPT" };

    const signedXdr = await this.resolver.resolveSignedEnvelope(signed.signedEnvelopeReference);
    const signedCheck = await this.signedVerifier.verifySignedEnvelope({
      signedEnvelopeXdr: signedXdr,
      authorization: request.authorization,
      expectedTransactionHash: unsigned.transactionHash,
    });
    if (!signedCheck.verified || signedCheck.transactionHash !== unsigned.transactionHash) {
      return { executed: false, code: "SIGNED_ENVELOPE_VERIFICATION_FAILED" };
    }

    const submission = await this.broadcaster.submitSignedEnvelope({
      signedEnvelopeXdr: signedXdr,
      transactionHash: unsigned.transactionHash,
      idempotencyKey: request.authorization.idempotencyKey,
    });
    if (submission.transactionHash !== unsigned.transactionHash) {
      return { executed: false, code: "SUBMISSION_HASH_MISMATCH" };
    }
    return {
      executed: true,
      code: "SIGNED_ENVELOPE_VERIFIED_AND_SUBMITTED",
      transactionHash: submission.transactionHash,
      providerRequestId: signed.providerRequestId,
      submittedAt: submission.submittedAt,
    };
  }
}
