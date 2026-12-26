# AION X Phase 8 — Isolated Custody Adapter & Testnet Execution Coordinator

**Status:** Provider-neutral integration contracts and fail-closed orchestration scaffold. No custody vendor selected and no real signing or broadcasting implementation.

## Components

- `CustodySigningProvider`: isolated HSM/MPC/external wallet adapter contract.
- `SignedEnvelopeResolver`: resolves an opaque provider reference to signed XDR.
- `SignedEnvelopeVerifier`: independent verification port for the signed envelope.
- `TestnetBroadcaster`: network submission port.
- `TestnetExecutionCoordinator`: orders authorization gate → unsigned XDR verification → provider capability checks → external signer request → signed-envelope retrieval → independent signed-envelope verification → broadcast.

## Hard requirements

1. Provider must keep key material external to the AION API and AI model processes.
2. Provider must support policy-bound signing and idempotent request handling.
3. Only Testnet is accepted by the initial adapter descriptor.
4. A signer receipt is not sufficient: signed XDR must be retrieved and independently verified before submission.
5. The transaction hash returned by the broadcaster must equal the independently verified transaction hash.
6. Production wiring must re-read trusted authorization, freeze and wallet state immediately before signing and atomically consume idempotency in durable storage.
7. Provider workload identity, mutual TLS, key policy, signing audit and incident response must be reviewed before connection.

## Deliberate omissions

- No vendor-specific HSM/MPC SDK or credentials.
- No private-key creation, import, export or storage.
- No signer implementation, signed-XDR verifier implementation or live Horizon broadcaster.
- No live Testnet transfer, USDC issuer selection/approval or Mainnet route.
- No claim of production readiness.

## Required decision before concrete integration

Select the custody/signing provider and environment, then complete vendor security review, threat model, data-flow review, recovery design, operational controls and a controlled Testnet integration plan. The interface is intentionally vendor-neutral until that decision is made.
