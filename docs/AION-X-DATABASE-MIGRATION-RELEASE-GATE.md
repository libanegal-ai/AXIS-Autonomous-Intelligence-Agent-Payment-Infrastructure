# AION X — Database Migration Release Gate

**Status: BLOCKED for application schema deployment.** Render connectivity is verified; the schema is not initialized.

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
- A disposable PostgreSQL 16 database accepts `prisma db push --accept-data-loss`.
- Governed-payment integration test passes against that disposable database.
- API identity/policy/wallet/Stellar boundary tests and demo build pass.

These checks validate the Prisma data model and service behavior against a freshly pushed disposable schema. They do **not** prove that the checked-in migration history can safely initialize or upgrade the Render database.

## Blocking findings

1. The checked-in migration directory does not contain a complete initial/baseline migration that creates the foundational `Organization`, `User`, `Agent`, and `AuditEvent` tables. Several later migrations assume those tables already exist.
2. `20261226050000_audit_chain_governance` intentionally aborts if `AuditEvent` already contains rows. This protects legacy audit records from being silently discarded or assigned fabricated hashes. It adds non-null chain fields and therefore requires an approved backfill strategy for a populated database.
3. The PostgreSQL CI job currently uses `prisma db push --accept-data-loss`, not `prisma migrate deploy`. It must not be described as migration-history validation.
4. The integration test verifies the service-level hash chain and distinct-approver workflow; it does not by itself prove the database append-only trigger, production backup/restore, or a live end-to-end wallet payment.
5. The currently deployed Render API service tracks `main`, while the governed-payment implementation is in Draft PR #71. The live API must not be represented as running the PR implementation.

## Required before initializing the Render database

1. Keep the database empty; do not create tables manually or run `db push --accept-data-loss`.
2. Add a reviewed, complete foundational baseline migration matching the base Prisma schema before the existing additive migrations. Verify enum, table, index, foreign-key and trigger definitions against the schema.
3. Add a disposable PostgreSQL CI job that runs `prisma migrate deploy` from an empty database and then runs the integration tests. Keep the existing `db push` job clearly labelled as schema-only validation if retained.
4. Verify the audit-chain trigger by asserting UPDATE and DELETE fail, and verify audit-chain verification after a fresh event is appended.
5. Run the exact migration sequence against a disposable PostgreSQL 18 database matching Render's major version. Record the migration table and schema inspection.
6. Only after CI and independent review pass, take a Render backup (where supported), verify the target is still empty, and apply the reviewed migration sequence. Confirm tables, indexes, constraints and `_prisma_migrations` afterward.
7. Deploy the API integration branch only after the PR is approved and the migration gate is satisfied. Do not switch the live API to unreviewed code.

## Populated-audit backfill rule

If any existing database contains `AuditEvent` rows, stop. Design and test an auditable legacy backfill that preserves original event IDs, actor/resource fields, metadata and timestamps; defines deterministic ordering for events sharing timestamps; computes hashes using the same canonicalization and SHA-256 algorithm as `AuditService`; and verifies the resulting chain before enforcing NOT NULL and append-only constraints.

## Safe current command

The existing CI command `npx prisma db push --accept-data-loss` is permitted only against the disposable CI database. Never run it against the Render database or production.

## Merge decision

PR #71 may remain open for code review, but must remain Draft until migration history, clean-database `prisma migrate deploy`, audit-trigger tests, populated-audit backfill design, and release review are resolved. Passing CI is a positive test result, not a waiver of these gates.
