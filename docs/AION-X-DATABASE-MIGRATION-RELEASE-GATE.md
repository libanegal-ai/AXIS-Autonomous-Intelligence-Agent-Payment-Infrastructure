# AION X — Database Migration Release Gate

**Status: CI-validated; Render initialization still awaits release approval.** The baseline and full migration sequence now pass on a disposable PostgreSQL 18 database. The live Render database remains empty and has not been modified.

## Live Render database inspection — 29 December 2026

The configured Render PostgreSQL resource was inspected after its IP allowlist was updated.

- Resource: `aion-x-postgres`
- Database: `aion_x_postgres`
- Engine: PostgreSQL 18.7
- Render status: Available
- Inspection SQL connection: successful
- Application tables found in non-system schemas: **0**
- The database is empty at the time of inspection; no application schema or migration history was found.

The allowlist contains the existing user IP plus the three Render inspection egress IPs:
- `154.115.222.70/32` — existing user source; retained
- `216.24.60.108/32`
- `216.24.60.109/32`
- `216.24.60.110/32`

No database password or connection URL is included in this document. No schema mutation or migration has been run.

## Verified on integration branch

- Prisma schema validation passes.
- Added `20261226020000_initial_baseline` before the existing AuthSession, MFA, audit-chain and governed-payment migrations. The baseline creates foundational organization, user, membership, agent, wallet, ledger and pre-chain audit tables; later migrations retain ownership of AuthSession, MFA, audit-chain and policy/payment tables.
- GitHub Actions run **#649** on the merge commit completed successfully. The Full Orbit demo build also passed in run **#46**.
- The CI job used a clean disposable **PostgreSQL 18** database and `prisma migrate deploy`; `prisma migrate status` confirmed the migration history is up to date.
- PostgreSQL governed-payment integration test passed, including persistence, idempotency, distinct approver and service-level audit-chain verification.
- Database append-only trigger test passed: direct UPDATE and DELETE were rejected, and the original audit event remained present.
- API identity, policy, wallet, Stellar, signing, XDR and custody-boundary tests passed; API type-check and Prisma schema validation passed.

This validates clean-database migration deployment and the tested integration behavior on PostgreSQL 18. It does **not** prove backup/restore, populated legacy audit backfill, live Render migration, live end-to-end wallet signing/broadcast, or independent security approval.

## Blocking findings

1. The live Render database is still empty; the migration sequence has only been applied to disposable CI PostgreSQL 18.
2. `20261226050000_audit_chain_governance` intentionally aborts if `AuditEvent` already contains rows. Preserve this safeguard. A populated legacy database requires a reviewed deterministic backfill; no backfill has been implemented or approved.
3. CI now uses `prisma migrate deploy` and tests the database trigger. This is stronger than schema-only `db push`, but it is not a backup/restore rehearsal or a live Render migration.
4. The integration test verifies the service-level hash chain and distinct-approver workflow. The trigger test verifies direct UPDATE/DELETE protection. Neither proves live end-to-end wallet signing/broadcast or production backup/restore.
5. The Render API service currently tracks `main`, while governed-payment implementation remains in Draft PR #71. The live API must not be represented as running the PR implementation.

## Required before initializing the Render database

1. Keep the database empty; do not create tables manually or run `db push --accept-data-loss`.
2. **Completed in code/CI:** foundational baseline migration is committed before the AuthSession and MFA migrations.
3. **Completed in CI:** clean PostgreSQL 18 `prisma migrate deploy`, migration status, governed-payment integration test, and audit append-only trigger assertions all pass.
4. Still required: review the baseline SQL against the Prisma schema and have the independent reviewers inspect migration and audit-chain behavior.
5. Still required: perform and verify a Render backup/restore rehearsal where supported; confirm the Render target remains empty immediately before migration.
6. After approval, apply the exact reviewed migration sequence to Render and confirm all expected tables, constraints, indexes and `_prisma_migrations` records.
7. Deploy the API integration branch only after PR approval and live migration verification. Do not switch the live API to unreviewed code.

## Populated-audit backfill rule

If any existing database contains `AuditEvent` rows, stop. Design and test an auditable legacy backfill that preserves original event IDs, actor/resource fields, metadata and timestamps; defines deterministic ordering for events sharing timestamps; computes hashes using the same canonicalization and SHA-256 algorithm as `AuditService`; and verifies the resulting chain before enforcing NOT NULL and append-only constraints.

## Safe current command

The existing CI command `npx prisma db push --accept-data-loss` is permitted only against the disposable CI database. Never run it against the Render database or production.

## Merge decision

PR #71 may remain open for code review. Clean-database migration deployment and audit-trigger CI gates now pass, but keep the PR Draft until independent review, backup/restore rehearsal, and live Render migration approval are complete. The legacy audit backfill remains a conditional gate only if any pre-existing AuditEvent rows are discovered. Passing CI is not a waiver of release approval.
