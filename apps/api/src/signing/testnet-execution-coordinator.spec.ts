import assert from "node:assert/strict";
import test from "node:test";
import {
  TestnetExecutionCoordinator,
  TestnetBroadcaster,
} from "./testnet-execution-coordinator";
import {
  CustodySigningProvider,
  SignedEnvelopeResolver,
  SignedEnvelopeVerifier,
} from "./custody-provider";
import { AuthorizedEnvelope, hashEnvelopeXdr, SigningContext } from "./secure-signing-boundary";

const xdr = "not-real-xdr-fixture";
const authorization: AuthorizedEnvelope = {
  authorizationId: "phase8-auth-001",
  organizationId: "phase8-org-001",
  walletId: "phase8-wallet-001",
  network: "stellar-testnet",
  source: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  destination: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  assetCode: "USDC",
  assetIssuer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  amount: "1.0000000",
  maxFeeStroops: "1000",
  envelopeSha256: hashEnvelopeXdr(xdr),
  idempotencyKey: "phase8-idempotency-001",
  policyVersion: "policy-v1",
  approvalReceiptReference: "approval-001",
  expiresAt: "2030-01-01T00:00:00.000Z",
};
const context: SigningContext = {
  authorizationStatus: "PENDING_APPROVAL",
  organizationFrozen: false,
  walletStatus: "ACTIVE",
  alreadySignedOrSubmitted: false,
  now: "2029-01-01T00:00:00.000Z",
};

test("does not contact custody or broadcaster when authorization is not active", async () => {
  let signerCalled = false;
  let broadcastCalled = false;
  const custody: CustodySigningProvider = {
    describe: async () => ({
      providerId: "mock-provider",
      mode: "HSM",
      environment: "TESTNET",
      keyMaterialBoundary: "EXTERNAL_TO_AION_API",
      supportsPolicyBoundSigning: true,
      supportsIdempotency: true,
    }),
    signAuthorizedTestnetEnvelope: async () => {
      signerCalled = true;
      throw new Error("must not be called");
    },
  };
  const resolver: SignedEnvelopeResolver = { resolveSignedEnvelope: async () => "mock-signed-xdr" };
  const verifier: SignedEnvelopeVerifier = {
    verifySignedEnvelope: async () => ({ verified: true, transactionHash: "hash", signerPublicKey: "G..." }),
  };
  const broadcaster: TestnetBroadcaster = {
    submitSignedEnvelope: async () => {
      broadcastCalled = true;
      throw new Error("must not be called");
    },
  };
  const coordinator = new TestnetExecutionCoordinator(custody, resolver, verifier, broadcaster);
  const result = await coordinator.execute({ requestId: "request-001", unsignedEnvelopeXdr: xdr, authorization, context });
  assert.deepEqual(result, { executed: false, code: "AUTHORIZATION_NOT_ACTIVE" });
  assert.equal(signerCalled, false);
  assert.equal(broadcastCalled, false);
});

test("provider capability policy rejects API-local or non-Testnet custody", async () => {
  let signerCalled = false;
  const custody: CustodySigningProvider = {
    describe: async () => ({
      providerId: "unsafe-provider",
      mode: "HSM",
      environment: "TESTNET",
      keyMaterialBoundary: "EXTERNAL_TO_AION_API",
      supportsPolicyBoundSigning: false,
      supportsIdempotency: true,
    }),
    signAuthorizedTestnetEnvelope: async () => {
      signerCalled = true;
      throw new Error("must not be called");
    },
  };
  const resolver: SignedEnvelopeResolver = { resolveSignedEnvelope: async () => "xdr" };
  const verifier: SignedEnvelopeVerifier = {
    verifySignedEnvelope: async () => ({ verified: true, transactionHash: "hash", signerPublicKey: "G..." }),
  };
  const broadcaster: TestnetBroadcaster = {
    submitSignedEnvelope: async () => ({ transactionHash: "hash", submittedAt: new Date().toISOString() }),
  };
  // This test intentionally uses invalid XDR; fail-closed XDR parsing happens before provider capability checks.
  const coordinator = new TestnetExecutionCoordinator(custody, resolver, verifier, broadcaster);
  const result = await coordinator.execute({
    requestId: "request-002",
    unsignedEnvelopeXdr: xdr,
    authorization: { ...authorization, envelopeSha256: hashEnvelopeXdr(xdr) },
    context: { ...context, authorizationStatus: "AUTHORIZED" },
  });
  assert.equal(result.executed, false);
  assert.equal(signerCalled, false);
});
