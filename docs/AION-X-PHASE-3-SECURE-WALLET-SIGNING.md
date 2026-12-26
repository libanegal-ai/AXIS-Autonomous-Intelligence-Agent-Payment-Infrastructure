# AION X Phase 3 — Secure Wallet & Signing Infrastructure

**Status:** Design and boundary-contract increment. No custody, key generation, signing, broadcast or live blockchain integration is implemented.

## Non-negotiable security invariant

AI agents can propose transaction intents. The policy service authorizes them. A separate signing boundary re-reads trusted authorization, wallet, organization freeze, expiry, idempotency and transaction-payload digest immediately before signing. AI models and ordinary API processes must never receive private keys, seed phrases, MPC shares, HSM credentials or raw vault secrets.

## Implemented in this increment

- Provider-neutral wallet descriptor with organization ownership, network, address, custody strategy and status.
- Opaque key-reference field only; it must reference a vault/HSM/MPC record and never contain secret material.
- WalletProvider contract for organization-scoped wallet lookup.
- SigningProvider contract intentionally has no implementation in this increment.
- Last-mile fail-closed signing gate requiring AUTHORIZED state, no emergency freeze, active wallet, unexpired authorization, exact canonical transaction digest match and no prior execution.
- Unit tests for allow/block paths.

## Target signing architecture

1. API accepts a payment intent and binds it to an immutable canonical transaction representation.
2. Financial Policy Engine creates or requires approval for an authorization.
3. Signing Orchestrator fetches authorization and wallet records from trusted storage; it does not trust agent-supplied context.
4. Orchestrator rechecks policy version, organization freeze, authorization status, expiry, wallet status, idempotency and exact transaction digest under concurrency-safe controls.
5. A dedicated signing service authenticates the orchestrator using workload identity and mutually authenticated transport.
6. Signing service uses HSM, MPC provider or approved custody integration. Key material remains isolated and non-exportable wherever supported.
7. Signed payload is returned as a short-lived opaque reference; API and model logs never contain private material.
8. A separate broadcaster submits the transaction with idempotent network handling.
9. Independent network verification confirms transaction hash, finality/ledger inclusion and actual asset, amount and recipient.
10. Reconciliation updates payment state and append-only audit events.

## Wallet modes

- EXTERNAL / NON_CUSTODIAL: user-controlled wallet signs externally; AION X stores public address and authorization metadata only.
- MPC: threshold signing through an independently secured provider; AION X never reconstructs shares.
- HSM: non-exportable keys in a managed hardware security boundary.
- SMART_ACCOUNT: contract/account abstraction, subject to network support and contract audit.
- UNDECIDED: default state; cannot sign or transact.

No custody mode is enabled by default. Custody selection requires legal, compliance, threat-model and operational review.

## Required controls before real signing

- HSM/MPC vendor assessment, key ceremonies, access separation, rotation, backup/recovery and incident runbooks.
- Canonical transaction serialization and independent digest recomputation at signer.
- Signing-time policy and freeze recheck; no reliance on a prior API decision alone.
- Atomic nonce/sequence and idempotency coordination per network/account.
- Replay protection, bounded retries and explicit transaction replacement rules.
- Rate limits, transaction simulation where supported, destination screening and risk controls.
- Signed audit evidence, key-use telemetry, alerting and break-glass governance.
- External penetration test, cryptographic review, disaster recovery test and legal/regulatory review.

## Explicit exclusions

This increment does not generate wallets or keys, hold user funds, implement custody, integrate Stellar SDK/Horizon, sign or broadcast transactions, enable USDC, or establish production readiness. Passing unit tests validates only the pure signing-gate logic, not the security of a future signer.
