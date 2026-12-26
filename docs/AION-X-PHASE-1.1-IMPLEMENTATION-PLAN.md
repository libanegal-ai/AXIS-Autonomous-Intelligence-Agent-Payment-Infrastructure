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
