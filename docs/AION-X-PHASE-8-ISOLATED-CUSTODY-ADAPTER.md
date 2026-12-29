# AION X Phase 8 — Isolated Custody Adapter

**Status:** Provider-neutral contracts and fail-closed orchestration scaffold. No provider selected; no real signing or broadcast.

## Components
- CustodySigningProvider: isolated HSM/MPC/external-wallet port.
- SignedEnvelopeResolver: resolves opaque provider reference to signed XDR.
- SignedEnvelopeVerifier: independent signed-XDR verification port.
- TestnetBroadcaster: network submission port.
- TestnetExecutionCoordinator: authorization → unsigned XDR verification → custody capability checks → external signing request → signed-envelope retrieval → independent verification → broadcast.

## Mandatory controls
1. Key material stays outside AION API and AI model processes.
2. Provider supports policy-bound signing and idempotency.
3. Initial adapter descriptor permits Testnet only.
4. Provider receipt alone is insufficient; signed XDR is independently verified before submission.
5. Submitted transaction hash must match independently verified hash.
6. Production wiring re-reads trusted authorization, freeze and wallet state immediately before signing and atomically consumes idempotency in durable storage.
7. Workload identity/mTLS, key policy, signing audit and incident response require review.

## Not implemented
No vendor SDK or credentials, key generation/import/storage, real signer, signed-XDR verifier implementation, Horizon broadcaster, live transfer, USDC issuer approval or Mainnet route.

## Required decision
Choose the custody/signing provider and environment, then complete vendor security review, threat model, data-flow review, recovery design and controlled Testnet integration plan. This interface remains vendor-neutral until that choice is made.
