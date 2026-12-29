# AION X — Database Migration Release Gate

**Status: BLOCKED for production migration; CI schema integration is not production migration evidence.**

## Verified on integration branch

- Prisma schema validation passes.
- A disposable PostgreSQL 16 database accepts `prisma db push --accept-data-loss`.
- Governed-payment integration test passes against that disposable database.
- API identity/policy/wallet/Stellar boundary tests and demo build pass.

These checks validate the Prisma data model and service behavior against a freshly pushed disposable schema. They do **not** prove that the checked-in migration history can safely upgrade an existing database.

## Blocking findings

1. The checked-in migration directory does not contain a complete initial/baseline migration that creates the foundational `Organization`, `User`, `Agent`, and `AuditEvent` tables. Several later migrations assume those tables already exist.
2. `20261226050000_audit_chain_governance` intentionally aborts if `AuditEvent` already contains rows. This protects legacy audit records from being silently discarded or assigned fabricated hashes. The migration adds non-null chain fields and therefore requires an approved backfill strategy for a populated database.
3. The PostgreSQL CI job currently uses `prisma db push --accept-data-loss`, not `prisma migrate deploy`. It must not be described as migration-history validation.
4. The integration test verifies the service-level hash chain and distinct-approver workflow; it does not by itself prove the database append-only trigger, production backup/restore, or a live end-to-end wallet payment.

## Required before production

1. Identify the exact target database and current schema/migration state. Do not point this process at production during development.
2. Take and verify a restorable backup; record the database engine/version and row counts for audit-related tables.
3. Reconcile the migration history with the actual deployed schema. Establish a reviewed baseline for databases that predate Prisma migrations; do not invent or mark migrations applied without comparing every relevant table, index, constraint, and enum.
4. Design and test an auditable legacy `AuditEvent` backfill. Preserve original event IDs, actor/resource fields, metadata, and timestamps; define deterministic ordering for events sharing timestamps; compute hashes using the same canonicalization and SHA-256 algorithm as `AuditService`; verify the resulting chain before enforcing NOT NULL and append-only constraints.
5. Test both paths on disposable PostgreSQL: a clean database and a representative copy of the legacy schema/data. Run `prisma migrate deploy` and verify rollback/recovery procedures.
6. Verify the append-only trigger by asserting UPDATE and DELETE fail, and verify audit-chain verification after backfill.
7. Obtain an independent review and explicit release approval before production execution.

## Safe current command

The existing CI command `npx prisma db push --accept-data-loss` is permitted only against the disposable CI database. Never run it against production.

## Merge decision

PR #71 may remain open for code review, but must not be merged as a production-ready release until migration history, populated-audit backfill, and the release checks above are resolved. Passing CI is a positive test result, not a waiver of these gates.
