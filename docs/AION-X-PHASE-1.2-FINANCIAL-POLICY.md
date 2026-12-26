# AION X Phase 1.2 — Financial Policy & Transaction Authorization

**Status:** Proposed implementation foundation — subject to integration, testing and security review.

## Security invariant

An AI agent may propose a payment. It must not authorize or sign it. A trusted policy service evaluates the intent, authoritative ledger spend, allowlists, emergency state and approval thresholds. A separate signing boundary must independently enforce the resulting authorization before any network submission.

## Implemented in this increment

- Pure, deterministic, fail-closed transaction policy evaluator.
- Organization and agent identity required on every intent.
- Mandatory idempotency key presence.
- Network, asset and recipient allowlists.
- Per-transaction, daily and monthly limits.
- Human approval decision above a configured threshold.
- Emergency freeze blocks all requests.
- Decimal-safe comparison using BigInt; no floating-point monetary arithmetic.
- Missing or invalid authoritative spend snapshot blocks when aggregate limits apply.
- Unit tests for allowlists, limits, approval, freeze and malformed amounts.

## Required next integration work

1. Persist organization and agent policies in PostgreSQL with versioning and effective dates.
2. Read cumulative spend from posted, reconciled ledger entries inside a serializable transaction.
3. Reserve spend atomically to prevent concurrent requests bypassing aggregate limits.
4. Persist payment intents and enforce unique organization-scoped idempotency keys.
5. Add approval requests, approver role separation, expiry, rejection and immutable decision audit.
6. Implement OWNER-controlled freeze release, ADMIN freeze activation and emergency controls.
7. Add organization-isolation, concurrency, replay and PostgreSQL integration tests.
8. Connect the authorization decision to a separate signing service; never expose signing keys to AI models.
9. Add rate limits, monitoring, incident response and independent security review.

## Important limitations

This module is a policy evaluator only. It does not create or execute a payment, reserve funds, query the ledger, sign transactions, or submit to Stellar. The caller must supply a trusted spend snapshot until the database-backed authorization service is implemented. The sample network and asset values in tests are fixtures, not production network or issuer configuration. Passing unit tests is not a production security approval.
