# AION X Payment Consolidation — Architecture Decision Record

- **Status:** Proposed; implementation and independent review required
- **Date:** 2026-12-28
- **Owner:** Axis Ledger Lab Ltd
- **Scope:** Consolidation of the wallet-link foundation, governed payment intents, execution approvals and Stellar reconciliation
- **Related work:** PR #35, PR #36 and PR #53

## 1. Decision summary

AION X must ship one coherent payment domain and one ordered Prisma migration history. The three open draft PRs are capability branches, not independently mergeable release units. Do not merge them in their current form merely because each branch has passing CI.

The consolidation branch should be based on the wallet-link and payment-execution foundation after its schema has been reviewed. Port the agent-credential and policy-governed intent capabilities into that branch through a deliberate schema and service integration. Retain one canonical set of models, enums, migration names and lifecycle transitions.

## 2. Non-negotiable security boundary

1. An AI agent may create a payment intent only within its authenticated organization, agent identity, credential scope and active status.
2. Store only a cryptographic digest of an agent bearer token. Return the raw token once at issuance; never log it.
3. An agent credential must not grant policy administration, human approval, wallet linking, transaction signing, broadcasting, cancellation authority or access to private keys.
4. The wallet owner remains in control of signing. AI models and agent runtimes must never receive raw private keys or unrestricted signing authority.
5. Policy evaluation and spend reservation must be deterministic, decimal-safe and transactionally consistent. Enforce per-payment caps, UTC-day spend limits, asset and recipient allowlists, expiry, revocation and idempotency.
6. A payment-intent API response is not proof of a signed, submitted, settled or reconciled payment.

## 3. Canonical domain responsibilities

| Domain | Responsibility | Must not imply |
|---|---|---|
| Agent credentials | Authenticate a scoped agent identity | Human approval or signing power |
| Payment policy | Define deterministic limits and allowlists | A guarantee that a transaction is safe |
| Payment intent | Record requested amount, asset, recipient, policy decision and idempotency | On-chain submission |
| Owner approval | Record explicit owner authorization with actor and timestamp | Wallet signature unless separately verified |
| Payment execution | Track a separately authorized signing/submission attempt | Successful settlement |
| Chain observation | Record network transaction identifiers and observed ledger facts | Internal ledger posting until reconciled |
| Reconciliation | Match expected execution to independently observed chain facts | Regulatory or security certification |
| Audit evidence | Preserve attributable, ordered, tamper-evident events | Immutability beyond the guarantees of its storage and controls |

## 4. Canonical payment lifecycle

The implementation must use one explicit state machine. Exact enum names may be adapted to existing code, but semantic transitions must remain distinct:

1. `INTENT_CREATED` — request persisted with authenticated organization and agent attribution.
2. `POLICY_REJECTED` or `POLICY_APPROVED` — deterministic policy result persisted.
3. `PENDING_OWNER_APPROVAL` — owner action required.
4. `OWNER_APPROVED` or `OWNER_REJECTED` — explicit human decision recorded.
5. `READY_FOR_SIGNATURE` — all pre-signing checks passed; no signature implied.
6. `SIGNED` — wallet boundary confirms a signature and records verifiable signing evidence.
7. `SUBMITTED` — network submission acknowledged and transaction hash recorded.
8. `CONFIRMED` — independent chain observation confirms the transaction.
9. `RECONCILED` — chain facts are matched to the internal execution and ledger posting is complete.
10. Terminal failure states must distinguish policy denial, expiry, owner rejection, signing failure, submission failure, chain failure and reconciliation exception.

No endpoint may skip an authorization boundary or promote a record based solely on a client-supplied status. State transitions must be server-side, validated, idempotent and audited.

## 5. Schema consolidation requirements

Before generating a consolidated migration:

- Compare all models and enums in PR #35, #36 and #53 against the current `main` schema.
- Keep one Organization, User, Membership, Agent, Wallet and AuditEvent foundation.
- Keep one canonical PaymentIntent model and one canonical PaymentPolicy model; do not create parallel intent or policy tables.
- Integrate execution and approval records through explicit foreign keys to the canonical intent. Preserve transaction hash, network, asset, amount, destination, submission state and reconciliation evidence as separate fields with appropriate uniqueness constraints.
- Preserve organization scoping on every payment, policy, credential, approval, execution and audit query.
- Preserve unique idempotency constraints at the organization boundary and prevent duplicate active reservations.
- Preserve actor attribution for both human and agent actions without inventing a human actor for machine-created requests.
- Use a single ordered migration chain. Resolve the competing initial migration histories before any merge; never ship duplicate initial migrations that create the same foundation tables.
- Review data migration/backfill and rollback implications before changing existing enum values or table ownership.

## 6. Required tests on the consolidated head

### Identity and authorization
- Expired, revoked, malformed and wrong-scope credentials are rejected.
- Credentials tied to paused/revoked agents are rejected.
- Organization and agent identity are derived from the credential, never trusted from request-body identifiers.
- Cross-organization reads and writes are denied.
- Credential status is rechecked in the same transaction as intent creation.

### Policy and accounting
- Decimal precision is exact; no floating-point arithmetic is used for monetary decisions.
- Per-transaction cap, daily spend cap, UTC boundary, allowlist and asset restrictions are tested.
- Concurrent requests cannot overspend a daily limit.
- Failed writes roll back spend reservations and associated audit events.
- Idempotent retries do not create duplicate intents or reservations.

### Approval, execution and reconciliation
- Agents cannot approve, sign, submit or reconcile their own intents through agent credentials.
- Rejected, expired or unapproved intents cannot reach signing.
- Client-supplied status changes are ignored or rejected.
- Duplicate submission attempts are idempotent.
- Network timeout and ambiguous submission outcomes are recoverable without duplicate payment.
- Reconciliation verifies network, transaction hash, source, destination, asset, amount, memo where applicable and final transaction result before ledger posting.
- A failed or mismatched chain observation cannot be posted as settled.

### Persistence and operations
- Run migrations from an empty PostgreSQL 16 database and from the supported prior schema.
- Run API typecheck, build, unit tests and PostgreSQL integration tests on the exact consolidated commit.
- Verify audit-chain ordering, hash validation and rollback behavior.
- Run staging with a dedicated AION X database; do not point tests or staging at unrelated or production databases.

## 7. Release gates

The following are mandatory before production promotion:

- [ ] One consolidated schema and migration history; no competing payment models or duplicate initial migrations.
- [ ] All exact-head CI checks pass on the final consolidated commit.
- [ ] PostgreSQL integration tests pass against a dedicated isolated database.
- [ ] Live desktop and iPhone WalletConnect tests pass, including mobile return-to-app and cancellation/error paths.
- [ ] Independent security review is completed and findings are resolved or formally accepted by the accountable owner.
- [ ] Stellar signing boundary and Horizon reconciliation are tested end-to-end on Testnet.
- [ ] Production secrets, origin allowlists, rate limits, backups, monitoring and incident procedures are reviewed.
- [ ] Explicit release approval is recorded.

A passing CI workflow is evidence of the checks it actually ran; it is not an independent security audit, production readiness approval, certification or regulatory authorization.

## 8. Safe implementation sequence

1. Freeze the three existing draft PRs; do not merge them as-is.
2. Treat PR #35 as the wallet-link foundation and PR #36 as the execution/reconciliation capability set, subject to review of their exact code and migration diffs.
3. Create one consolidation branch from the reviewed foundation; port PR #53 credential and policy-governed intent capabilities with explicit conflict resolution.
4. Remove duplicate migrations/models and produce one ordered migration chain.
5. Implement and test the lifecycle and cross-domain invariants in this ADR.
6. Run the complete test suite against a clean PostgreSQL 16 database and the supported upgrade path.
7. Perform live wallet compatibility tests and independent security review.
8. Only then request final review and consider merging.

## 9. Current evidence and limitations

At the time this ADR was written, PR #35, PR #36 and PR #53 were open Draft pull requests. Their previously recorded CI runs passed on their respective heads, but those results do not validate a future consolidated commit. The API service was deployed from `main`, not from these unmerged branches. A dedicated AION X PostgreSQL staging instance and live desktop/mobile wallet verification had not been established in the recorded deployment checks.

This ADR is a consolidation specification. It does not claim that the integration, external wallet tests, independent security review or production release has been completed.
