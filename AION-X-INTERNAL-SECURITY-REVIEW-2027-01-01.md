# AION X — Internal Security Review Notes

**Date:** 1 January 2027  
**Review target:** `hardening/production-readiness-baseline`  
**Latest CI-validated commit:** `aa37c2a86fc4d95d00c5358ff692f437ea657809`  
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

### F-05 — Secret scanning remains a repository-setting gate; SBOM and SAST now evidenced
A pinned CodeQL workflow for JavaScript/TypeScript and weekly Dependabot checks for npm and GitHub Actions are present. CodeQL run `53078960281` completed successfully on commit `aa37c2a86fc4d95d00c5358ff692f437ea657809`. The API CI generated and uploaded CycloneDX SBOM artifact `aion-x-api-sbom` (artifact ID `18377316772`, SHA-256 `2447c2dc8d48a0b45e0511cc7036a3b2ef6c3e4e7acccef7b86ec453f8751d8e`; expires 1 April 2027). Secret scanning and push protection still require confirmation in repository Security settings; do not claim they are enabled until verified.

## Latest CI evidence

On hardening branch commit `aa37c2a86fc4d95d00c5358ff692f437ea657809`:
- API, PostgreSQL and dependency security: run `53078960286` — success; clean PostgreSQL migrations, type-check, build, bootstrap/CORS, health/readiness, identity, agent credentials/wallet links, financial policy, Stellar boundaries, Fystack sandbox, PostgreSQL integration/concurrency, high/critical dependency audit, CycloneDX SBOM generation and upload all completed successfully.
- CodeQL JavaScript/TypeScript: run `53078960281` — success.
- SBOM artifact `aion-x-api-sbom`: artifact ID `18377316772`, SHA-256 `2447c2dc8d48a0b45e0511cc7036a3b2ef6c3e4e7acccef7b86ec453f8751d8e`.

The historical Vercel deployment status failures on an earlier commit were caused by deployment rate limiting; they are not application test failures or evidence of successful deployments.

## Release gates

- [ ] Four independent reviewers submit their own findings and approval; do not fabricate or proxy these.
- [x] Pin GitHub Actions and add CodeQL plus Dependabot workflows on the hardening branch.
- [x] Verify CodeQL run and add SBOM generation/upload (run `53078960281`; artifact `18377316772`).
- [ ] Enable/confirm GitHub secret scanning and push protection in repository Security settings.
- [ ] Remove Vercel integration and stale Vercel repository metadata/status checks; verify Render is the only deployment target.
- [ ] Confirm exact production CORS origins against the actual Render environment.
- [ ] Verify Render liveness and PostgreSQL readiness after an approved deployment.
- [ ] Complete witnessed end-to-end payment, wallet signing, Horizon reconciliation and replay/idempotency checks.
- [ ] Complete independent threat model, penetration test, backup/restore drill, monitoring and incident-response evidence.
- [ ] Obtain customer/pilot validation before commercial claims.

**Final classification:** Testnet demo / pre-production hardening. Not Mainnet-ready, not custody-ready, and not approved for real-money processing.


## Threat model

An internal engineering threat-model baseline is now recorded at [`docs/security/AION-X-THREAT-MODEL.md`](docs/security/AION-X-THREAT-MODEL.md). It documents assets, trust boundaries, STRIDE-style threat scenarios, observed controls, and open validation gates. It is a draft for independent review, not an independent audit or VAPT report.
