# AION X — Phase 1.1 Secure Identity Implementation Plan

**Status:** Engineering workstream opened; implementation not yet complete  
**Branch:** aion-x/phase-1.1-secure-identity  
**Base:** main

## Scope

Deliver the first secure identity and organisation authorization increment on top of the Phase 1 Financial Core foundation.

## Work packages

1. **Schema and migrations** — session persistence using hashed opaque secrets; MFA state and hashed recovery codes; hashed single-use password-reset tokens with expiry; required indexes and constraints; reviewed migrations.
2. **Authentication** — Argon2id password hashing; login/logout; session rotation; idle and absolute expiry; password reset; credential-change session revocation; rate limits.
3. **MFA** — TOTP enrolment and proof-of-possession; hashed single-use recovery codes; reauthentication for sensitive changes; revoke other sessions after MFA activation/replacement.
4. **Organisation authorization** — authentication guard; membership guard; role/action policy mapping; tenant-scoped service patterns; deny-by-default.
5. **Audit** — login outcomes, MFA events, session revocation, recovery, membership/role changes; redaction tests.
6. **Validation** — unit/integration tests; cross-tenant access tests; privilege escalation tests; session fixation/replay and recovery-code reuse tests; dependency/configuration review.

## Suggested sequence

- 1.1-A: schema design, Prisma validation and migration review.
- 1.1-B: password authentication and opaque session lifecycle.
- 1.1-C: MFA and recovery workflows.
- 1.1-D: organisation membership and role guards.
- 1.1-E: audit coverage, security tests and release review.

## Explicit exclusions

No wallet custody, private-key generation, signing, blockchain payments, USDC settlement, production deployment or security certification.

## Definition of done

A work package is complete only when code, migration where applicable, tests and documentation are committed and reviewed. A merged pull request alone is not proof of production readiness.


## Implementation progress — 26 December 2026

The current branch contains an initial code increment:
- Password hash and verification helpers using Node.js scrypt as an interim implementation; the architecture's preferred Argon2id target remains subject to a benchmark and security decision.
- Opaque random bearer-session tokens; only SHA-256 token digests are persisted.
- Six-digit RFC 6238 TOTP verification helper.
- Login, current-session inspection and logout endpoints under `/v1/auth`.
- Persistent `AuthSession` Prisma model and PostgreSQL migration.
- Unit tests for the credential primitives and a GitHub Actions workflow intended to run Prisma generation, TypeScript checking and those tests.

### Explicitly incomplete

This is not a complete or production-ready identity system. MFA enrolment and encrypted TOTP-secret storage, recovery-code lifecycle, password reset, session listing/revocation across devices, login rate limiting and abuse controls, tenant-isolation integration tests, audit event integration, session cleanup, secure browser cookie/CSRF strategy, operational secret management and independent security review remain outstanding. The current API returns a bearer token in the login response; clients must protect it and must not log it. The workflow has been added, but no successful CI run has yet been observed.


### MFA implementation increment

The branch now also contains:
- TOTP secret generation and AES-256-GCM authenticated encryption at rest.
- MFA setup and confirmation endpoints; successful confirmation returns ten one-time recovery codes.
- Login-time TOTP or single-use recovery-code verification when MFA is enabled.
- MFA disable requiring password reauthentication and a current TOTP code.
- Session revocation after MFA activation or disablement.
- Prisma models and SQL migration for MFA credentials and recovery codes.

Configuration: set MFA_ENCRYPTION_KEY to a base64-encoded 32-byte key. Generate a fresh value with `openssl rand -base64 32`; store it in a secrets manager, not source control. Losing or rotating this key without a controlled re-encryption process makes stored MFA secrets undecryptable.

The MFA setup response includes the TOTP secret once to support authenticator-app enrolment. The client must display it securely, never log it, and require HTTPS. Recovery codes are returned only at confirmation and must be shown once to the user. MFA activation revokes all sessions, including the current session, so the user must sign in again using MFA.

Still required before production: brute-force/rate-limit controls, MFA setup throttling, robust recovery-code replacement workflow, CSRF/cookie strategy for browser clients, audit events, tenant-aware RBAC, secret rotation/recovery procedures, integration tests against PostgreSQL, dependency and security review, and successful CI evidence.


### Organisation RBAC implementation increment

The branch now includes an initial deny-by-default organisation access guard:
- Authenticates the bearer session before resolving organisation access.
- Requires a UUID `X-Organization-Id` request header.
- Resolves the user's exact organisation membership from the compound organisation/user key.
- Rejects non-members and enforces a minimum role hierarchy: OWNER > ADMIN > OPERATOR > VIEWER.
- Adds `@MinimumOrganizationRole(...)` metadata for endpoint-level access requirements.
- Adds sample endpoints for current organisation context, ADMIN-level access and OWNER-level access.
- Adds an authenticated `GET /v1/auth/organizations` endpoint to list the caller's memberships and organisation IDs.
- Adds role hierarchy unit tests.

The guard is a reusable authorization foundation, not yet proof that every future resource query is tenant-safe. Each domain service must scope reads and writes by the authenticated `organizationId` from the guard context; never trust an organization ID supplied only in a request body or URL. Cross-tenant integration tests and role-change/audit workflows remain release gates.


### Audit & Governance implementation increment

The branch adds an organisation-scoped audit event service with:
- Sequential event numbering per organisation and a chain-head record.
- SHA-256 event hashes linked to the previous event hash.
- Canonical JSON serialization so key ordering does not alter verification.
- Serializable database transactions with bounded conflict retries when appending events.
- Database trigger blocking ordinary UPDATE and DELETE operations on audit events.
- Login success, logout, MFA enable and MFA disable audit records for each organisation membership.
- Admin-only paginated audit listing and Owner-only full-chain verification endpoint.
- Audit migration deliberately stops if legacy AuditEvent rows already exist; those rows require an explicit, reviewed backfill rather than being silently assigned false integrity hashes.

Endpoints:
- `GET /v1/organizations/current/audit?limit=50`
- `GET /v1/organizations/current/audit/verify` (OWNER only)

The hash chain is tamper-evident, not tamper-proof: a database superuser or compromised infrastructure administrator may be able to alter data and database controls. Production needs external/WORM anchoring, least-privilege database roles, retention policy, monitoring and independent security review. Audit metadata must never contain passwords, access tokens, MFA secrets, recovery codes, private keys or full payment credentials.
