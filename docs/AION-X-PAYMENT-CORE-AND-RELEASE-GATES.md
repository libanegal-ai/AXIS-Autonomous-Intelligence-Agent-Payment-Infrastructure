# AION X Payment Core — implementation and release gates

## Security model

AION X is non-custodial by default. An agent can request a payment, but cannot hold a private key, sign a transaction, bypass an approval, or mark a payment confirmed. The policy engine is deny-by-default. Payment requests are immutable in their material fields after creation; a changed amount, asset, network, or destination requires a new idempotency key and a new approval.

## Payment request lifecycle

`PENDING_APPROVAL → APPROVED → SUBMITTED → CONFIRMED`

Terminal alternatives: `REJECTED`, `FAILED`, `EXPIRED`.

- Organization policy must be explicitly enabled for an exact network + asset pair.
- Enforce positive exact decimal amounts, per-transaction cap, daily aggregate cap, expiry, organization membership, and idempotency.
- A requester cannot approve their own request.
- Approval requires the configured number of distinct eligible human approvers.
- A successful approval authorizes a human-controlled wallet to sign; it does not sign or broadcast on behalf of the user.
- Submission records a transaction hash. Confirmation must be independently checked against the selected Stellar network's Horizon history and the exact transaction envelope/operation (source, destination, asset, amount, memo, network); a browser callback or user-supplied “success” flag is not proof.
- Ledger posting is permitted only after independent chain verification. Repeated callbacks must be idempotent.

## Persistence

Migration `20261227020000_payment_governance_core` adds organization-scoped policy, payment intent, distinct human approval, and execution/reconciliation records. Numeric values use PostgreSQL NUMERIC(36,18), never JavaScript floating-point arithmetic. Unique constraints enforce organization idempotency, one approval per user per intent, and one execution per intent / transaction hash.

## Agent approval and execution boundary

The payment policy/approval workflow is separate from agent identity and wallet-link proof. A SEP-53 verified wallet proves control of a wallet address only; it does not grant spending authority. No AI process receives private keys. Production signing requires wallet-side human approval or a separately audited signer with explicit governance and hardware-backed key controls; that signer is not part of this milestone.

## Reconciliation acceptance tests

1. Same idempotency key + same payload returns the original intent; same key + changed payload is rejected.
2. Disabled or missing policy, unsupported network/asset, malformed decimal, zero/negative amount, cap breach, or expired request is denied.
3. Requester self-approval is denied; duplicate approval is idempotent/rejected; approvals from distinct authorized users satisfy threshold.
4. Rejected/expired intents cannot be submitted.
5. Duplicate transaction hash cannot be attached to a second intent.
6. Reconciliation checks transaction existence, successful result, network, source, destination, asset, exact amount and memo before confirming.
7. Duplicate/reordered chain events cannot double-post a ledger journal.
8. Organization A cannot read, approve, submit, or reconcile Organization B's intents.
9. Every state transition produces an append-only audit event with actor, timestamp, intent, prior state and new state.

## External release gates (cannot be certified by repository CI)

- Real desktop and iPhone WalletConnect matrix: connect, disconnect, deep-link return-to-app, SEP-53 sign/verify, transaction preview, reject, approve, submit and app-resume; capture sanitized device/app/browser/network evidence.
- Independent security review by a reviewer other than the implementer; include threat model, authorization/IDOR, replay/idempotency, session/MFA, policy bypass, key handling, dependency and infrastructure review; track findings and retest.
- Dedicated isolated staging API and PostgreSQL. Never point staging at production.
- Horizon-backed integration tests on Stellar Testnet using disposable test accounts and no real funds.
- Production release only after legal/compliance review, operational monitoring, incident response, backup/restore, key management, and explicit owner approval.

## Status discipline

A passing GitHub Actions run proves only the checks executed in that workflow. It is not proof of real-device behavior, independent assurance, Mainnet readiness, or production safety. No production deployment, production migration, custody, autonomous signing, or Mainnet transaction is authorized by this document.
