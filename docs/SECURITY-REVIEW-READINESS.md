# AION X — Security Review Readiness

**Purpose:** Give independent reviewers a reproducible scope and evidence checklist. This document does not represent a completed audit.

## Review baseline

Review the exact commit SHA proposed for judging or release. Record the SHA, review date, reviewer identity/organization, tools and versions, scope, exclusions, findings, severity, remediation commit(s), retest outcome and attributable sign-off.

## Critical trust boundaries to verify

| Boundary | Required invariant | Suggested evidence |
|---|---|---|
| Agent credential | May create payment intents only; cannot approve, sign, broadcast, reconcile or access keys | Positive and negative authorization tests; credential-scope review |
| Human approval | Requester cannot self-approve where distinct approval is required | Tests for same-user rejection and separate-user success |
| Organization isolation | A user or credential cannot read or mutate another organization’s records | Cross-tenant authorization tests for every relevant controller |
| Spending policy | Per-transaction and aggregate limits, recipient/network allowlists and freeze controls fail closed | Boundary-value tests; concurrent reservation tests |
| Wallet ownership | Wallet-link challenge is domain-bound, single-use and expiry-checked | SEP-53 challenge replay, expiry and wrong-domain tests |
| Signing | API has no wallet private keys; signed XDR is bound to the authorized intent | Secret/code search; XDR mutation and mismatch tests |
| Reconciliation | Horizon result, not agent input, determines settlement state | Invalid hash, failed transaction, duplicate and retry tests |
| Audit chain | Audit writes are atomic with protected state changes and tampering is detectable | Rollback, concurrent append and database-trigger tests |
| Bootstrap | First-owner route is one-time, secret-gated, rate-limited and closed after initialization | Empty/non-empty DB tests, invalid secret and replay tests |
| Deployment | CORS and wallet-link domain are explicit; secrets are not exposed in client bundles or logs | Render configuration review, build artifact scan and HTTP smoke tests |

## Reproducible automated checks

From the repository root:

```bash
cd apps/api
npm ci
export DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public"
npx prisma validate
npx prisma generate
npm run typecheck
npm run build
npm run test:identity
npm run test:agent-credentials
npm run test:wallet-links
npm run test:policy
npm run test:wallet
npm run test:stellar
npm run test:signing
npm run test:xdr
npm run test:custody
npm audit --audit-level=high
```

Demo checks:

```bash
cd apps/demo
npm ci
npm run build
npm audit --audit-level=high
```

The GitHub Actions workflow `.github/workflows/security-quality-gates.yml` runs the same API and demo gates on relevant pull requests and pushes to `main`.

## Required reviewer outputs

- [ ] Exact reviewed commit SHA recorded.
- [ ] Threat model and trust boundaries reviewed.
- [ ] Authentication, MFA, RBAC and tenant isolation reviewed.
- [ ] Agent credential scope and revocation reviewed.
- [ ] Approval separation and policy-limit race conditions tested.
- [ ] SEP-53 challenge domain binding, expiry and replay protection tested.
- [ ] XDR authorization binding and wallet custody boundary reviewed.
- [ ] Horizon verification and idempotent reconciliation reviewed.
- [ ] Audit-chain atomicity, immutability and rollback behavior tested.
- [ ] Bootstrap, CORS, deployment configuration and secret handling reviewed.
- [ ] All findings assigned severity and tracked to remediation.
- [ ] Fixed findings retested against the remediation commit.
- [ ] Reviewer provides attributable final disposition and sign-off.

## Current status

Automated checks are intended to provide repeatable build, type, test and dependency-audit evidence. They do not independently establish that every security property above is satisfied. A signed external review, including findings and retest evidence, remains an open gate until completed by independent reviewers.

Known dependency-audit context must remain visible: the repository has previously reported moderate advisories in the demo dependency tree where npm reported no safe automatic fix. Do not suppress, mislabel or silently override advisories; reassess current results on the reviewed commit and document any accepted residual risk.
