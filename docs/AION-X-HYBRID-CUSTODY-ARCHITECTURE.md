# AION X — HSM + MPC Hybrid Custody Architecture

**Document ID:** AION-SEC-CUSTODY-001  
**Version:** 0.1  
**Status:** Proposed Architecture — Design Review Required  
**Date:** 26 December 2026  
**Applies to:** AION X Stellar-first wallet and payment infrastructure

## 1. Purpose and decision

This document defines a provider-neutral custody architecture for AION X. The selected direction is a **hybrid control model** combining:

1. **MPC threshold signing** for distributed transaction-key control, where the complete private key is never reconstructed in one application process or host.
2. **HSM-backed protection and control** for eligible key shares, administrative/recovery credentials, and high-assurance control-plane signing, subject to the selected provider's actual Ed25519, key-import, attestation, and policy capabilities.
3. **Independent AION X authorization and transaction verification** outside the AI model and outside the custody provider's policy boundary.

This is a design direction, not a claim that a specific HSM/MPC product has been selected, integrated, certified, or deployed.

### Important interpretation

“Hybrid” does **not** mean that every payment must be signed twice by an HSM and an MPC network. For Stellar Ed25519 accounts, the implementation must select a coherent signing mode:

- **MPC Ed25519 mode:** threshold MPC produces the Ed25519 signature accepted by the Stellar account.
- **Stellar multisignature mode:** separately controlled signer keys, potentially HSM-backed, satisfy the account's on-ledger signer weights and thresholds.
- **Combined governance:** MPC protects the operational signer while independently controlled HSM-backed authority protects designated administration, recovery, or treasury operations.

The selected mode must be explicit per wallet policy and validated against the provider and Stellar account configuration.

## 2. Non-negotiable security principles

- AI models never receive private keys, seed phrases, key shares, HSM credentials, or unrestricted signing APIs.
- The API may request a signature but cannot decide that a request is authorized by itself.
- The signer independently validates a short-lived, single-use authorization envelope and independently parses the exact Stellar XDR.
- No caller-supplied network label is trusted. The signer derives expected network and account policy from trusted wallet configuration.
- Default-deny: unknown assets, networks, destinations, operation types, fee levels, memos, expired approvals, stale policy versions, and unverifiable signatures are rejected.
- Idempotency and replay protection are durable and atomic.
- High-risk changes (new signer, policy relaxation, recovery, key rotation, freeze removal) require separate privileged approval and an auditable ceremony.
- A successful CI run is not a security certification or proof of live payment execution.

## 3. Trust boundaries

| Zone | Components | Trust rule |
|---|---|---|
| Z0 — Untrusted intent | AI agent, user prompt, external tools | Treat all text and tool output as untrusted data |
| Z1 — AION application | API, orchestration, policy service, ledger | Authenticated, tenant-scoped; cannot access key material |
| Z2 — Authorization service | Policy evaluation, approval service, durable nonce/idempotency store | Issues narrow, expiring authorization only after policy and approval checks |
| Z3 — Signing boundary | Isolated signer workload, XDR parser, provider adapter | Re-reads trusted state; verifies exact transaction before asking custody provider |
| Z4 — Custody domain | MPC nodes, HSMs, protected shares, provider control plane | Key material remains within custody boundary; independent access controls |
| Z5 — External network | Stellar Horizon/RPC and ledger | Submission is not settlement; verify independently from network evidence |

No production credential should be shared across zones. Use workload identity and mutually authenticated transport between Z2, Z3, and Z4.

## 4. Reference transaction flow

1. Agent submits a payment intent with organization, wallet, network, asset, issuer, amount, destination, and idempotency key.
2. API authenticates the actor and resolves organization and wallet scope.
3. Policy service evaluates wallet status, agent permissions, allowlists, velocity, per-transaction and aggregate limits, asset/network restrictions, and risk signals.
4. Approval service obtains human approval where policy requires it. Approval must bind to the exact transaction fields and policy version.
5. Authorization service creates a short-lived envelope binding: organization, wallet, expected network, source, destination, asset code and issuer, amount, fee ceiling, memo policy, unsigned XDR digest, idempotency key, policy version, approval receipt, issue time, expiry, and unique nonce.
6. Isolated signer retrieves authoritative wallet, freeze, approval, policy, and nonce state from trusted services; it does not trust API-supplied copies.
7. Signer independently parses XDR and checks every transaction field against the authorization envelope. It rejects unexpected operations, extra signatures, fee-bump envelopes, invalid timebounds, memo violations, and mismatched network configuration.
8. Signer atomically consumes the authorization nonce/idempotency reservation before signing, with a recoverable state machine for provider timeouts.
9. Custody adapter invokes the selected MPC or HSM-backed signing capability under provider-side policy and workload identity.
10. Signer verifies the returned signed XDR independently: signature validity, expected signer identity/weight, transaction hash, and exact authorized transaction fields.
11. A separately controlled broadcaster submits the signed envelope. Submission result is not treated as proof of ledger inclusion.
12. A verifier queries independent Stellar network evidence and confirms transaction hash, successful result, source, destination, asset, amount, and ledger inclusion.
13. Reconciliation records final status and immutable audit evidence. Ambiguous outcomes remain pending and are reconciled; they are never blindly re-signed.

## 5. Separation of duties

| Function | Owner | Must not be combined with |
|---|---|---|
| Agent intent | AI / user | Key custody |
| Policy decision | AION policy service | AI prompt alone |
| Human approval | Authorized human approver | Agent identity |
| Authorization envelope | Authorization service | Custody provider's unilateral approval |
| XDR validation | Isolated signer | API request parser alone |
| Key-share operations | MPC/HSM provider | AI runtime |
| Broadcast | Network adapter | Key material storage |
| Ledger verification | Independent verifier | Broadcast response alone |
| Recovery / rotation | Dual-control operations | Single administrator |

For sensitive actions, require separation between requester and approver. Provider administrator access must be separately protected, logged, and reviewed.

## 6. Wallet tiers and signing policy

### Tier A — User-controlled / non-custodial
- User retains key control.
- AION may prepare transactions and request delegated or user-approved signing.
- No server-side custody implied.

### Tier B — Operational wallet
- Provider-managed MPC Ed25519 signing, with shares distributed across independently controlled nodes or trust domains.
- HSM protection for key shares where provider architecture supports it.
- Tight transaction limits, recipient allowlists, short authorization expiry, and rapid freeze/revocation.
- Small operational balances only, subject to risk approval.

### Tier C — Treasury / high-value wallet
- Prefer Stellar native multisignature thresholds with independently controlled signers where operationally suitable.
- HSM-backed signer(s) and/or separately governed MPC signer(s), with distinct administrators and approval paths.
- Dual or multi-person approval, time delays for policy changes, withdrawal caps, and tested recovery.
- No automated policy relaxation or AI-only release.

Wallet tier, balance caps, signer threshold, approval thresholds, and recovery procedure must be configurable and approved before any live funds are introduced.

## 7. Required provider capabilities and evaluation

No vendor is preselected. A provider must be evaluated for:

- Stellar Ed25519 support and exact signing semantics.
- MPC key generation (prefer distributed key generation where supported), threshold configuration, share refresh/resharing, and recovery.
- HSM protection of shares or keys, FIPS/security attestations where relevant, hardware boundary and administrative separation.
- Transaction-aware policy enforcement or a documented way for AION's isolated signer to enforce policy before provider signing.
- Workload identity, mTLS, scoped API credentials, rotation, and least privilege.
- Idempotent signing requests, request correlation, timeout behavior, and safe retry semantics.
- Independent signed-XDR retrieval and verification.
- Multi-region resilience without silently weakening signing thresholds.
- Audit export, immutable event evidence, incident response, support model, data residency, subcontractors, and contractual controls.
- Security assessment reports and their scope, date, exceptions, and applicability to the proposed service.

A marketing claim or certification badge is not sufficient. Review actual product documentation, architecture, contractual terms, and test evidence.

## 8. Failure, recovery, and incident controls

- **Provider unavailable:** fail closed; do not fall back to an unprotected local key.
- **Timeout after signing request:** query provider by stable request ID; reconcile before retry.
- **Broadcast timeout:** query network by transaction hash before any resubmission.
- **Authorization revoked or wallet frozen:** reject before signing, even if an earlier API request was accepted.
- **Suspected key-share compromise:** freeze affected wallet, revoke credentials, invoke provider incident process, rotate or migrate signers under dual control.
- **Lost MPC node/share:** use documented provider resharing/recovery; never reconstruct the full key in AION application infrastructure.
- **Signer or policy compromise:** stop signing, preserve evidence, revoke workload identities, rotate credentials, and require explicit incident closure before resuming.
- **Disaster recovery:** test restore of non-secret configuration, audit evidence, authorization state, and provider connectivity; key recovery must follow a separately approved ceremony.

## 9. Stellar-specific verification requirements

Stellar transaction signatures authorize the transaction envelope; signer weights and thresholds determine whether account authorization is sufficient. AION's signer must therefore verify both the exact transaction and the expected signer/account configuration.

- Pin the expected Stellar network passphrase from trusted wallet configuration.
- Parse XDR with a maintained Stellar SDK and reject unsupported envelope types.
- Verify source account, destination, asset code and issuer, amount, fee, sequence, timebounds, memo, and operation count.
- Enforce account signer and threshold expectations before signing and verify the returned signature against the expected public key.
- Handle sequence-number races and account-level transaction ordering with durable coordination.
- Distinguish transaction submission from successful ledger inclusion and final reconciliation.
- Confirm issuer and asset trustline requirements before any USDC use; do not assume a token code alone identifies an asset.

Stellar native multisignature and threshold controls may complement off-chain MPC/HSM custody; they are not interchangeable. Their operational and recovery consequences must be tested before wallet activation.

## 10. Implementation gates

| Gate | Deliverable | Exit evidence |
|---|---|---|
| G0 | Threat model and data-flow review | Reviewed attack tree, trust boundaries, abuse cases |
| G1 | Provider-neutral interfaces | Contract tests and fail-closed behavior |
| G2 | Vendor due diligence | Written capability matrix, security evidence, contract review |
| G3 | Isolated signer prototype | Workload identity, mTLS, independent XDR parse and verification |
| G4 | Testnet custody integration | Controlled test wallet, key ceremony evidence, signing and recovery tests |
| G5 | Testnet end-to-end | Signed transaction, broadcast, independent ledger verification, reconciliation |
| G6 | Independent security review | Findings triaged and critical/high issues resolved |
| G7 | Mainnet readiness decision | Separate written approval, legal/compliance review, limits, incident runbooks |

Passing one gate does not imply approval for the next. No Mainnet path is enabled by this design document.

## 11. Required test matrix

- Wrong organization, wallet, source, network, asset issuer, amount, destination, or fee.
- Expired, replayed, revoked, or policy-version-stale authorization.
- Approval receipt mismatch and requester/approver conflict.
- Frozen wallet and revoked workload identity.
- Malformed XDR, fee-bump envelope, multiple operations, unexpected memo, invalid timebounds, wrong sequence, unexpected signer.
- Provider timeout before and after signature creation.
- Duplicate concurrent signing requests and duplicate broadcasts.
- Signed-XDR tampering and transaction-hash mismatch.
- Horizon/network outage and delayed ledger inclusion.
- MPC node loss, provider failover, share refresh, credential rotation, recovery ceremony.
- Tenant isolation, audit completeness, and privileged administrator abuse.

## 12. Current implementation status

As of this document version:

- PR #12 (Phase 7) and PR #13 (Phase 8) are open Draft pull requests.
- The latest observed CI runs for the updated Phase 7 and Phase 8 heads completed successfully.
- Phase 8 contains provider-neutral interfaces and a fail-closed coordinator scaffold.
- No concrete HSM/MPC vendor, credentials, key generation, custody implementation, signed-XDR verifier implementation, or Horizon broadcaster is integrated.
- No live Testnet payment, USDC transfer, or Mainnet payment has been performed by this work.
- No independent security audit or certification is claimed.

## 13. References

- Stellar Developer Docs — Signatures and Multisig: https://developers.stellar.org/docs/learn/fundamentals/transactions/signatures-multisig
- Stellar Developer Docs — Operations and Transactions: https://developers.stellar.org/docs/learn/fundamentals/transactions/operations-and-transactions
- Stellar Developer Docs — Contract Accounts: https://developers.stellar.org/docs/build/guides/contract-accounts

These references explain Stellar protocol behavior; they do not validate any AION X implementation or custody vendor.
