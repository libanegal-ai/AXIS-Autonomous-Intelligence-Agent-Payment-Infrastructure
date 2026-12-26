# AION X Phase 6 — Secure Signing Boundary

**Status:** Provider-neutral signing authorization contract and fail-closed envelope binding checks. No signer implementation, key custody, signature creation or transaction broadcast.

## Implemented in this increment

- Immutable authorization envelope fields: organization, wallet, Testnet network, source, destination, asset code + issuer, exact decimal amount, fee ceiling, XDR SHA-256, idempotency key, policy version, approval receipt reference and expiry.
- API-side fail-closed checks for authorization status, organization freeze, active wallet, expiry, duplicate execution and exact XDR digest.
- Isolated signer provider interface returning opaque references only.
- Unit tests for valid authorization, XDR substitution, Mainnet rejection, approval state, freeze, wallet state, expiry and replay.

## Mandatory signer-side controls before any real signature

The isolated signer must independently:
1. Retrieve the authoritative authorization and wallet state from trusted services; never trust caller-supplied policy snapshots.
2. Parse the XDR with the pinned Stellar SDK and verify Testnet network passphrase.
3. Verify source account, exactly one permitted payment operation, destination, asset code and issuer, exact amount, memo policy, sequence, timebounds and fee ceiling.
4. Recompute the transaction hash/digest itself and compare it with the authorization.
5. Verify approval receipt authenticity and separation of duties.
6. Enforce idempotency atomically and reject expired, revoked, frozen or previously executed authorizations.
7. Authenticate workload identity using mTLS or equivalent; return only opaque signature references and fingerprints.
8. Keep private keys, seed phrases, MPC shares and HSM credentials outside the API and AI model process.

## Explicitly not implemented

- No real signer, HSM, MPC or external-wallet provider selected.
- No private key generation, storage, import or access.
- No signature creation, transaction submission, broadcasting or live Testnet payment.
- No Mainnet path, production custody, USDC issuer approval or production deployment.

## Release gates

Before a controlled Testnet payment, select and threat-model a custody/signing provider, implement signer-side XDR parsing and independent checks, add atomic replay protection, audit/reconciliation, integration tests and security review. Production requires separate legal, compliance, operational and security assessment.

**Safety principle:** AI may request; policy authorizes; an isolated signer independently verifies; network evidence confirms. This PR supplies only the request/authorization boundary, not the signer.
