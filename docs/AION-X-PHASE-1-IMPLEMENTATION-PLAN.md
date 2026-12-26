# AION X — Phase 1 Financial Core Implementation Plan

**Status:** Initial code foundation committed on a feature branch; implementation incomplete.

## Work packages

1. Identity and organisation authentication
2. Tenant membership and role-based authorization
3. Agent registry and scoped permission model
4. Wallet abstraction and custody decision record
5. PostgreSQL persistence and migration baseline
6. Double-entry ledger posting service
7. Append-only audit event service
8. Automated tests and security validation

## Current repository baseline

The initial branch adds a NestJS API shell, a health endpoint, Prisma lifecycle integration, a PostgreSQL schema, an environment template and setup documentation.

## Required next engineering increments

- Add schema validation and initial migration after Prisma validation.
- Implement authentication with secure password hashing, session/token rotation and account recovery controls.
- Add organisation-scoped authorization guards and tests for cross-tenant access denial.
- Implement agent registration and permission evaluation; default newly registered agents to paused.
- Implement ledger posting inside a database transaction, with per-asset debit/credit equality, idempotency and immutable posted entries.
- Add audit event creation in the same transaction as sensitive state changes where feasible.
- Add integration tests for duplicate idempotency keys, unbalanced journals, tenant isolation and audit traceability.

## Explicit non-goals for this increment

No private-key custody, wallet signing, live blockchain payments, USDC enablement, production deployment, licensing or security certification is claimed.
