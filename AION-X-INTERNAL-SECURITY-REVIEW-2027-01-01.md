# AION X — Internal Security Review Notes

**Date:** 1 January 2027  
**Review target:** `hardening/production-readiness-baseline`  
**Commit reviewed:** `634467fc82280c63413a02c773085fb7f3f2d1e0`  
**Review type:** Internal AI-assisted source review; not an independent human audit, penetration test, or certification.

## Executive result

**Decision: NO-GO for Mainnet, custody, or real-money production.** The reviewed branch is a meaningful hardening baseline for the hosted Stellar Testnet demo. The four GitHub Actions check runs attached to the reviewed commit completed successfully: API/PostgreSQL/dependency security, PostgreSQL integration, and identity. Two external Vercel deployment status checks on the same commit report deployment rate limiting; these are not application test failures, but they prevent an all-checks-green interpretation.

## Files and controls inspected

- `apps/api/src/main.ts`: response security headers, request correlation ID, Render proxy trust, global API prefix, explicit CORS setup, port validation and shutdown hooks.
- `apps/api/src/cors-config.ts`: production requires exact HTTPS origins and fails closed when no origins are configured.
- `apps/api/src/identity/agent-credential.controller.ts`: admin-only credential management and a distinct agent runtime endpoint for payment-intent creation.
- `apps/api/src/identity/agent-credential.service.ts`: cryptographically random 32-byte bearer credentials, SHA-256 digest persistence, one-time secret return, scope/expiry/activation/revocation checks, issuer membership checks, and per-credential throttling.
- `apps/api/src/identity/organization-access.guard.ts`: session authentication, organization membership binding and role enforcement.
- `apps/api/src/identity/audit.service.ts`: per-organization sequence/hash chain written transactionally; bounded verification endpoint.
- `apps/api/src/financial-policy/financial-policy.service.ts`: agent active-state checks, wallet-link checks, emergency freeze, allowlists, transaction/daily/monthly limits, idempotency, distinct-approver enforcement and re-evaluation at approval.
- `apps/api/src/financial-policy/testnet-payment-reconciliation.service.ts`: Stellar Testnet Horizon lookup and comparison of source, destination, amount, native asset and transaction success before marking an authorization executed.

## Positive controls observed

1. Agent credentials are restricted to `payment_intents:create`; the runtime route creates an intent and does not expose an agent signing or broadcast operation.
2. Credential tokens are generated from 32 random bytes and only their digest is stored.
3. Credentials require activation, must be unexpired and unrevoked, and are rejected if the issuing user loses active organization membership.
4. Payment approvals reject self-approval and re-check the emergency freeze, agent state, linked wallet and current policy.
5. Payment intent idempotency rejects reuse of a key for a different intent.
6. Reconciliation is hard-coded to Stellar Testnet native XLM and checks Horizon transaction/operation evidence before recording execution.
7. Audit events and their chain head are updated in the same database transaction.
8. Production CORS configuration fails closed and restricts origins to exact HTTPS origins.

## Findings and remaining verification

### F-01 — CI action references were mutable tags (addressed in follow-up commit)
The API workflow now pins checkout and setup-node to verified full commit SHAs. A separate CodeQL workflow also pins checkout and CodeQL actions to immutable SHAs. Continue to verify action SHAs when upgrading; this is supply-chain hardening, not evidence that prior actions were compromised.

### F-02 — Vercel integration/statuses remain attached to the repository
The repository metadata still advertises a Vercel homepage, and the reviewed commit has two failing external Vercel status contexts (`aion-x-stellar-demo` and `aionx-pr19-migration-validation`) with deployment-rate-limit descriptions. The application PR itself says Render is the hosting target. Remove the Vercel GitHub App/integration and update repository homepage metadata in GitHub Settings; these account/repository settings cannot be changed by this source-code review. Do not report Vercel as fully removed until the repository metadata and status contexts are cleared.

### F-03 — Independent review is still outstanding
The pull request has no submitted review records at the time of this review. This document is an internal AI-assisted review only. It does not represent four independent reviewers or replace their signed findings and approvals.

### F-04 — Production operational evidence is incomplete
No evidence was attached here for a witnessed clean-clone judge walkthrough, a backup/restore drill, disaster-recovery objectives, production alerting/incident response, independent penetration testing, or a paid customer pilot. Render liveness/readiness must be checked after an approved deployment.

### F-05 — Secret scanning and SBOM still require confirmation
A pinned CodeQL workflow for JavaScript/TypeScript and weekly Dependabot checks for npm and GitHub Actions have now been added to the hardening branch. Their first successful runs and repository alert settings must still be verified. Secret scanning and SBOM generation are not proven by these files; confirm/enable GitHub secret scanning and add an SBOM artifact step before release.

## CI evidence on reviewed commit

The GitHub Actions checks attached to `634467fc82280c63413a02c773085fb7f3f2d1e0` were observed as completed successfully:
- API, PostgreSQL and dependency security
- PostgreSQL integration
- Identity
- API, PostgreSQL and dependency security (second workflow job/check)

Two external Vercel deployment status contexts were observed as failures due to deployment rate limiting. These must not be described as application test failures, nor as successful deployments.

## Release gates

- [ ] Four independent reviewers submit their own findings and approval; do not fabricate or proxy these.
- [x] Pin GitHub Actions and add CodeQL plus Dependabot workflows on the hardening branch.
- [ ] Verify first CodeQL run, enable/confirm secret scanning, and add SBOM generation.
- [ ] Remove Vercel integration and stale Vercel repository metadata/status checks; verify Render is the only deployment target.
- [ ] Confirm exact production CORS origins against the actual Render environment.
- [ ] Verify Render liveness and PostgreSQL readiness after an approved deployment.
- [ ] Complete witnessed end-to-end payment, wallet signing, Horizon reconciliation and replay/idempotency checks.
- [ ] Complete independent threat model, penetration test, backup/restore drill, monitoring and incident-response evidence.
- [ ] Obtain customer/pilot validation before commercial claims.

**Final classification:** Testnet demo / pre-production hardening. Not Mainnet-ready, not custody-ready, and not approved for real-money processing.
