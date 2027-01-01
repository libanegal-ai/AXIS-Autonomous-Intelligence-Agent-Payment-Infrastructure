# AION X — Render Release Alignment Plan

**Prepared:** 1 January 2027  
**Owner:** Axis Ledger Lab Ltd  
**Target hosting:** Render only  
**Current release decision:** HOLD — preserve the currently live Testnet API and demo; do not merge or redeploy until the gates below are completed.

## 1. Verified live Render state

The connected Render workspace was inspected read-only.

| Service | Branch / root | Live commit | Live deployment |
|---|---|---|---|
| `aion-x-api` | `main` / `apps/api` | `06ceb78d95c365e3159507f34e88a72276008072` | `dep-dcrgq12vcj2c73f46j20` |
| `aion-x-full-orbit-demo` | `submission/full-orbit-final-ready` / `apps/demo` | `770622afee5ca35e9442d52dc027b79b6df999ed` | `dep-dcratanlk1mc73asjjeg` |

Both services reported `live` and `not_suspended` at inspection. The API is configured for automatic deployment on commits to `main`; therefore, any new commit merged/pushed to `main` may trigger a live API deployment. No Render configuration or deployment was changed while preparing this plan.

## 2. GitHub source drift

### API

- Current GitHub `main`: `650090fa8eb3670200e49fe0d21bfb206ad757a5`.
- Live API commit: `06ceb78d95c365e3159507f34e88a72276008072`.
- GitHub comparison: `main` is 34 commits ahead of the live API commit.
- API lockfile on `main` pins `@stellar/stellar-sdk 17.5.0` and `@stellar/js-xdr 5.0.0`.

### Demo

- Render builds from `submission/full-orbit-final-ready`, not `main`.
- Live demo commit: `770622afee5ca35e9442d52dc027b79b6df999ed`.
- The comparison between this live demo commit and current `main` is diverged (223 commits ahead and 122 behind, measured from the merge base). This is not a safe basis for a blind branch switch or merge.
- Demo lockfile on the Render branch pins `@stellar/stellar-sdk 17.5.0` and `@stellar/varial-sdk 7.0.0`.

### PR #93 — production-readiness hardening

- PR: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/93
- Head: `a1bf3e4661775179ee6c418a5c931d74fd4d0f7b`.
- PR is open and not merged. GitHub reports it is not currently mergeable.
- Relative to current `main`, the PR head has diverged: 39 commits ahead and 31 behind; merge base is `6c948a259454a005c91ff980050a3fb7d5cf8b81`.
- The latest workflow runs queried for the PR head show API CI/security, CodeQL and identity checks completed successfully. This does not make the PR mergeable or authorize deployment.
- The PR itself records independent review, secret-scanning confirmation, exact Render CORS verification and post-deployment readiness as open gates.

## 3. Release principles

1. Keep Stellar Testnet and native XLM as the only demonstrated payment scope.
2. Preserve agent least-privilege: agents create intents only; they do not approve, sign, broadcast, reconcile or access wallet keys.
3. Preserve distinct human approval and wallet-owner signing.
4. Do not change production database schema, environment variables, CORS origins, wallet-link domain or secrets as part of branch alignment.
5. Do not deploy an unreviewed branch or use `prisma db push` against the Render database.
6. Do not claim independent security audit, Mainnet readiness, custody readiness or real-money production approval.

## 4. Required alignment sequence

### Gate A — freeze and inventory

- [x] Read current Render API and demo service configurations.
- [x] Record live deployment IDs and commits.
- [x] Compare live API commit to current `main`.
- [x] Compare live demo commit to current `main`.
- [x] Confirm PR #93 state and compare its head to current `main`.
- [ ] Export and retain current Render environment-variable *names* and non-secret configuration; never copy secret values into GitHub.
- [ ] Confirm PostgreSQL backup/restore capability and take an approved backup before any schema-affecting release.

### Gate B — reconcile source branches off production

- [ ] Create a reviewed integration branch from the current intended source of truth.
- [ ] Integrate demo changes by explicit cherry-pick/rebase or reviewed PR; do not merge the divergent demo branch wholesale.
- [ ] Integrate PR #93 only after reviewing conflicts against the current `main` and resolving them in an isolated branch.
- [ ] Run API and demo lockfile installs, type-check/build, all unit tests, clean PostgreSQL migrations, concurrency/replay/audit tests, CodeQL and dependency audit on the exact candidate commit.
- [ ] Verify the candidate still enforces the agent/human/wallet-owner trust boundary.

### Gate C — staging and live verification

- [ ] Deploy the candidate to an isolated preview/staging service, not the current live service.
- [ ] Verify API liveness and PostgreSQL readiness.
- [ ] Verify exact CORS origins and `WALLET_LINK_DOMAIN` against the real demo hostname.
- [ ] Verify first-owner bootstrap and remove its one-time secret immediately after use.
- [ ] Run the witnessed agent intent → policy → distinct approval → wallet-owner signing → Stellar Testnet submission → Horizon verification → API reconciliation workflow.
- [ ] Verify replay/idempotency, rate limiting, audit-chain integrity, failure rollback and mobile wallet return-to-app.
- [ ] Obtain and attach the actual four independent reviewers' findings; do not represent their availability as completed reviews.

### Gate D — controlled release

- [ ] Obtain explicit release approval after all prior gates pass.
- [ ] Deploy API and demo from the same reviewed release record/compatible source revision.
- [ ] Verify the resulting Render deployment commit IDs, health/readiness, CORS, wallet connection and end-to-end Testnet flow.
- [ ] Update this document with exact deployment IDs, commit SHAs, timestamps and test evidence.

## 5. Current blockers and decision

**Do not merge PR #93 or switch the demo branch as an automatic fix.** Current branch divergence plus the API's automatic deployment setting makes that unsafe without an isolated integration and staging cycle.

The next safe engineering task is to build and validate a dedicated integration candidate, preserving both currently live services until that candidate passes all release gates.

## 6. Scope and evidence caveats

- Stellar SDK `17.5.0` is later than the SDK `17.4.0` cited in the Protocol 30 upgrade guide; this is compatibility evidence, not proof of every runtime integration.
- Horizon's live protocol/core/horizon version response was not independently verified in this check.
- Render `live` status proves deployment state, not successful end-to-end governed payment behavior.
- Historical Testnet transfers do not by themselves prove the AION X agent-policy-approval workflow initiated them.
- This is a release alignment plan, not an external security audit or production certification.
