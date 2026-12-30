# AION X ZIP Import Review

**Source archive:** `Aionx.zip`  
**Review date:** 30 December 2026  
**Target:** `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`  
**Staging branch:** `chore/aionx-zip-import-review`

## Import decision

The archive was inspected before integration. It contains 119 ZIP entries: a project source snapshot under `axis/`, three GitHub Actions workflows, API/demo source, Prisma schema and migrations, documentation/evidence, and `aion-x-fixes.patch`.

The archive's patch modifies 26 existing files. It is not a clean additive patch: several changed files overlap active security and payment-engine work. Applying the archive wholesale would risk replacing newer work already present on the repository's active branches.

## Mandatory conflict to resolve before applying

The archive contains a shared-auth-rate-limit migration named:

`20261230010000_shared_auth_rate_limit`

and an implementation based on `AuthRateLimitBucket`.

The current dedicated PR #75 implements a PostgreSQL-backed rate limiter using `AuthRateLimitAttempt` and migration:

`20261230190000_shared_auth_rate_limit`

These are competing implementations of the same security control. They must be reconciled into one schema, one migration history, and one tested implementation. Do not apply both migrations or overwrite PR #75 with the archive version.

## Other overlapping work

The archive patch also touches authentication, identity/audit, credential security, financial-policy authorization, reconciliation, Stellar XDR verification, API bootstrap/configuration, Prisma schema, package metadata, demo runtime, and the technical-hardening document.

These areas overlap active payment-engine, wallet-signing, reconciliation, tenant-integrity, and authentication pull requests. Each change must be compared against the current target branch and retained only where it adds a verified improvement.

## Integration sequence

1. Rebase/compare the archive patch against current `main` and active PR heads.
2. Resolve the shared-auth-rate-limit implementation and migration conflict with PR #75.
3. Port non-conflicting changes as minimal commits; do not replace whole files from the older snapshot.
4. Run API, demo, Prisma validation, migration replay, and exact-head GitHub Actions.
5. Run real PostgreSQL integration and concurrent multi-instance rate-limit tests.
6. Keep the work in a draft PR until all checks pass; do not merge or deploy based on archive presence alone.

## Current verification boundary

This review records archive contents and known overlap. It does **not** claim that the archive patch has been applied, that tests passed, that the migrations were replayed against PostgreSQL, or that the application is production-ready.

## Archive inventory

- Root: `AGENTS.md`, `aion-x-fixes.patch`
- Workflows: `aion-api-identity.yml`, `full-orbit-demo.yml`, `render-live-smoke.yml`
- API: agents, identity/auth, policy, signing, Stellar/reconciliation modules and tests
- Database: Prisma schema and migration history, including MFA replay protection and shared auth rate limiting
- Demo: browser demo runtime and documentation
- Documentation: release status, testnet evidence, judge runbook, architecture, policy, custody, deployment and evidence records
