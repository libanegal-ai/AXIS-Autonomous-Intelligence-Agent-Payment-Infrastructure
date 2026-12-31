# AION X — Final Release Status and Remaining Acceptance Gates

**Status date:** 30 December 2026, 00:20 UTC  
**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure  
**Hosting:** Render only  
**Network scope:** Stellar Testnet, native XLM

## Verified deployment state

| Component | Current state | Evidence |
|---|---|---|
| Render API | Live; branch `main`; commit `d23fe396bab222d4f932579a30125fd475f1965b` | Deploy `dep-dcq1219ksfps73fhvuug` |
| Render Full Orbit demo | Live; branch `submission/full-orbit-final-ready`; commit `47df56c55d81e81a630eff7eeb3bea2832b55454` | Deploy `dep-dcq19k2jnfac73dt03vg` |
| Public API health | PASS, HTTP 200 and expected service identity | [Smoke test run 52602170775](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52602170775) |
| Demo-origin CORS | PASS, allowed origin returned on preflight | [Smoke test run 52602170775](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52602170775) |
| Public demo HTTP | PASS, HTTP 200 and AION X page content | [Smoke test run 52602170775](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52602170775) |
| Demo CI | PASS for payment recovery and technical hardening; chunk budget and high/critical dependency gate passed | [CI run 52606109700](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52606109700) |
| PostgreSQL migrations | 7 applied; 17 application tables; 0 incomplete at last inspection | Render/API deployment record |

## Confirmed product evidence

- Twelve Stellar Testnet native XLM transfers are recorded in [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md), total 3,143.0000000 XLM.
- The demo preserves pending API payment intent and transaction hash across reloads, resumes the existing authorization, and attempts safe reconciliation rather than blindly broadcasting a duplicate.
- The API-governed path requires API authentication, an organization, an active agent and a distinct human approval where policy requires it.
- Wallet signing remains explicit and user-controlled. No private key is stored in the demo.

## Latest technical hardening

- The demo branch now splits the Stellar SDK and Varial wallet provider into separate chunks. The successful CI build emitted a 487.01 KiB Stellar SDK chunk and a 12.06 KiB wallet-provider chunk; all JavaScript chunks passed the 500 KiB budget.
- CI now fails on high/critical demo dependency advisories. Two moderate advisories remain (`@stellar/varial-sdk` and `semver`), both previously reported with `fixAvailable=false`; no unsafe forced upgrade was made.
- The new hardening commit has passed GitHub Actions, but Render deploy history has not yet shown that commit as live. Do not treat the optimized build as deployed until Render confirms it.

## Mandatory acceptance gates still open

These are evidence gates, not tasks that can be truthfully marked complete by documentation or CI alone.

1. **One witnessed governed payment:** capture a single fresh run with linked evidence for agent ID, payment intent ID, policy result, distinct approver identity, wallet signature, transaction hash, Horizon success/ledger and API authorization status `EXECUTED`.
2. **Authenticated judge walkthrough:** in a clean browser session, authenticate against the Render API, select the organization and active agent, and demonstrate the backend-governed path. The UI's `LOCAL DEMO RULES` mode is not evidence of API policy enforcement.
3. **Reviewer evidence:** attach the actual findings and sign-off from the four independent reviewers. Reviewer availability is not equivalent to completed review.
4. **Dependency triage:** resolve or explicitly accept and document the two moderate `semver` advisories associated with `@stellar/varial-sdk`; retain the npm audit output and assess the demo bundle-size warning.
5. **Customer validation:** attach actual user interviews or pilot evidence. Do not claim five interviews or a pilot until they have happened and are recorded.
6. **Wallet compatibility:** retain the already-reported iPhone WalletConnect connection attempts as owner-reported testing, and attach a reproducible current desktop/mobile return-to-app walkthrough. Do not ask the owner to repeat previously reported attempts.

## Safe judge procedure

1. Open the [Render Full Orbit demo](https://aion-x-full-orbit-demo.onrender.com).
2. Enter the Render API base URL `https://aion-x-api-knbr.onrender.com`.
3. Authenticate using the project's own account credentials and MFA. Never place credentials in this document, source code, screenshots or logs.
4. Select the organization and an active agent. Confirm the UI indicates an authenticated API connection rather than `Not connected — local demo rules only`.
5. Create or resume the payment intent. Verify the distinct human approver is not the requester.
6. Have the wallet owner review the exact transaction and explicitly sign in their wallet. The assistant, agent credential and API must not sign for the owner.
7. Verify the resulting hash on Stellar Horizon Testnet, then confirm the API authorization is `EXECUTED`.
8. Save redacted evidence: timestamps, IDs, policy outcome, approver identity/role, wallet public address, transaction hash, ledger and reconciliation response. Never save passwords, MFA codes, access tokens or secret keys.

## Claims that remain prohibited

Do not claim 100/100 judging score, guaranteed win, Mainnet readiness, production custody, independent security certification, regulatory approval, or a completed customer pilot. Successful Testnet transfers and passing public HTTP checks do not establish those claims.

**Release decision:** The Render deployment and automated public smoke checks are live and passing. AION X remains a Testnet demonstration until the witnessed governed payment and the external evidence gates above are completed.


## Live operations update — 30 December 2026

The connected Render workspace was rechecked after the API and demo deployments.

- API service `aion-x-api`: live on `main`, deploy `dep-dcq1219ksfps73fhvuug`, commit `d23fe396bab222d4f932579a30125fd475f1965b`.
- Full Orbit demo: live on `submission/full-orbit-final-ready`, deploy `dep-dcq19k2jnfac73dt03vg`, commit `47df56c55d81e81a630eff7eeb3bea2832b55454`.
- Render PostgreSQL 18.7: all seven Prisma migrations applied, 17 application tables, no incomplete or rolled-back migrations.
- Live row counts: 0 organizations, users, agents, wallets, spending policies, payment authorizations, audit events, ledger journals or ledger entries.
- The Render database is on the Free plan and currently shows an expiry date of 28 January 2027. It is not a durable production database commitment.
- Public API health, demo HTTP and demo-origin CORS smoke tests passed in [run 52602170775](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52602170775).

### Agent-runtime scope clarification

The currently deployed schema does not contain an `AgentCredential` or `AgentCredentialRateLimit` table, nor the wallet-link challenge/verified-wallet tables. The current deployed payment API demonstrates authenticated organization-user payment authorization for an agent record; it does not yet prove the complete machine-credential agent runtime or backend wallet-link proof lifecycle. Do not describe those capabilities as production-implemented until their separate integration is merged, tested and deployed.

### Atomic-audit hardening

[PR #73](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/73) passed API and PostgreSQL 18 checks in [run 52644271126](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52644271126), then was squash-merged into the Full Orbit integration branch. It makes policy/payment/approval/freeze/reconciliation writes atomic with their audit events and adds rollback tests. It has **not** been merged to `main` or deployed to Render.

PR #71 remains Draft and currently not mergeable against the latest `main`. It must be reconciled with current main and the remaining agent-credential/wallet-link implementation before release. The live Render database has no payment authorization or audit-event records, so a witnessed API-governed payment is still outstanding.

## Verification update — 31 December 2026

The latest API governance hardening commit is `4c7cd6a25bf83cb15ea0d787ab9256be783a014c`.

- [GitHub Actions run 52986870859](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52986870859) completed with **success**.
- The `identity` job passed, including API type-check and identity, financial-policy, wallet and Stellar-boundary tests.
- The `postgres-integration` job passed against disposable PostgreSQL 18: Prisma schema validation, migration application/history checks, API type-check, governed-payment integration test and database-enforced append-only audit-trigger checks.
- The governed-payment integration test now exercises the approval-to-reconciliation path against PostgreSQL, stubbing only the external Horizon HTTP boundary. It checks persisted `EXECUTED` status, transaction hash and ledger, duplicate reconciliation idempotency, and the resulting three-event audit chain.
- The same integration test includes rejection assertions for transaction-limit, network-allowlist and recipient-allowlist violations, as well as requester self-approval rejection.

**Important boundary:** This CI success proves the checked-in code and disposable PostgreSQL integration scenario pass. It does not prove that this commit is deployed to Render, that the live Render database contains a witnessed governed payment, or that the complete machine-credential agent runtime and wallet-link lifecycle are live. Those acceptance gates remain open until their own evidence is attached.

## Additional PostgreSQL rollback coverage — 31 December 2026

Commit `183f6ad9a3168e26315d5dc90cd2ee8f7ba4c58c` extends the main-branch governed-payment PostgreSQL integration test with explicit failure-path assertions:

- Payment-intent creation rolls back when its audit event cannot be persisted.
- A distinct human approval rolls back when its audit event cannot be persisted.
- Reconciliation does not persist `EXECUTED` or a transaction hash when the reconciliation audit event fails.
- The audit chain remains verifiable after the successful operations; deliberately failed transactions leave no partial business-state writes.

The change is committed to `main`. GitHub Actions has not yet returned a run for this exact commit at the time of this update; therefore these new assertions are **committed but CI-pending**, not yet reported as passing.

### CI result for the rollback coverage

The follow-up fix is committed as `55dd24555bbffca0d65a2aa9812b46d558450b0b`. GitHub Actions run [52987538927](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52987538927) completed successfully:

- `identity`: PASS.
- `postgres-integration`: PASS.
- PostgreSQL 18 migration/schema checks: PASS.
- Governed-payment integration test, including audit-failure rollback checks for intent creation, distinct approval and reconciliation: PASS.
- Database-enforced append-only audit trigger: PASS.

This supersedes the earlier CI-pending note for commit `183f6ad9a3168e26315d5dc90cd2ee8f7ba4c58c`. The verified follow-up commit is `55dd24555bbffca0d65a2aa9812b46d558450b0b`.


## Live repository and Render reconciliation — 31 December 2026

A fresh read-only check of GitHub and the connected Render workspace confirms the following:

| Item | Verified state | Evidence |
|---|---|---|
| Main branch | The read-back before this documentation update was `d9724c7057d3279f045f079517aaad1f0e0c83dd`; this release-status reconciliation is committed as `f2499fdd75cf1d8c5e0052e5f372528528632b2f` | GitHub commit read-back |
| Latest tested API code | `55dd24555bbffca0d65a2aa9812b46d558450b0b` | [CI run 52987538927](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52987538927), success |
| Render API service | `aion-x-api`; branch `main`; current live deploy `dep-dcq1219ksfps73fhvuug`; commit `d23fe396bab222d4f932579a30125fd475f1965b` | Render service/deploy read-back |
| Render demo | `aion-x-full-orbit-demo`; branch `submission/full-orbit-final-ready` | Render service read-back |
| Auto-deploy | Enabled for both services on commits to their configured branches | Render service configuration |

**Deployment gap:** The currently live API deploy is still on `d23fe396...`, not the latest main commit `d9724c7...` or the tested code commit `55dd245...`. The demo remains on its separate submission branch. Therefore the latest API rollback tests are verified in CI but are **not yet verified as deployed**. No manual production deploy was triggered during this audit.

**PR #71 reconciliation:** Current comparison reports `integration/aion-x-full-orbit-into-main` as diverged from `main` (31 commits ahead, 34 behind). Its diff contains a mixture of older feature implementation and deployment/docs changes; it is not safe to merge wholesale. Port only individually reviewed missing changes, resolve migration/history differences, then rerun the full CI suite before any merge.

### Remaining work — hard release blockers

1. Reconcile and implement the machine-agent credential lifecycle on `main` (issue, activate, expire/revoke, scope, hash-at-rest, rotation and rate limiting) with PostgreSQL integration tests. Preserve the rule that an agent credential can create intents only and cannot approve, link wallets, sign or broadcast.
2. Complete the wallet-link challenge lifecycle on `main`: canonical-host/domain validation, nonce/challenge expiry and one-time consumption, signature verification, replay protection, and persisted wallet ownership proof. Cover concurrency and rollback in PostgreSQL tests.
3. Produce one redacted, witnessed end-to-end governed payment linking agent credential and agent ID → intent ID → policy decision → distinct human approver → wallet-owner signature → Stellar Testnet transaction → Horizon verification → persisted `EXECUTED` state and audit evidence. The previously reported seven (and other documented transfers) are transaction evidence, not by themselves proof of this entire governed workflow.
4. Reconcile the Render demo branch with the reviewed `main` implementation, then verify the public demo and API against the exact deployed commit. Do not call the latest CI commit deployed until Render reports it live and smoke tests pass.
5. Attach the independent reviewers' actual findings/sign-offs, dependency advisory disposition, and genuine customer/pilot evidence. These are human/external evidence requirements and cannot be fabricated by code changes.

**Release decision as of this check:** API governance and PostgreSQL rollback integration tests pass in CI. The latest code is not yet live on Render, the complete machine-credential and wallet-link lifecycles are not proven live, and the witnessed full-workflow/external review gates remain open. AION X is still a Stellar Testnet demonstration, not a production financial service.

## Render PostgreSQL live read-only verification — 31 December 2026

Read-only inspection of Render resource `aion-x-postgres` (`dpg-dcptmevb9u1s738l2ig0-a`) confirms:

- Database status: available; PostgreSQL 18; Free plan; expiry currently shown as 28 January 2027.
- Public schema: 18 tables, including the seven application migrations and `_prisma_migrations`.
- Applied, non-rolled-back migrations: 7.
- Current application records: 0 organizations, 0 users, 0 agents, 0 wallets, 0 spending policies, 0 payment authorizations, and 0 audit events.
- The API service has `DATABASE_URL`, `CORS_ORIGINS`, and `AION_X_RELEASE_SHA` environment variable names configured; values were not read.

**Interpretation:** The Render database is provisioned and migrated, not empty of schema. It is empty of application/business records. This confirms infrastructure readiness for a controlled demo seed/onboarding, but does not prove live authenticated user onboarding, machine-agent runtime, payment approval or audit evidence.

**Important limitation:** The API's deployed commit remains `d23fe396bab222d4f932579a30125fd475f1965b`, while main contains newer API integration tests. No deploy or production data mutation was performed as part of this read-only check.

## Machine-agent credential runtime — implemented and CI-verified, 31 December 2026

Machine-agent credential runtime has now been added to `main`.

- Database model and migration: `AgentCredential`, migration `20261231100000_agent_credentials`.
- Lifecycle: human ADMIN issues an inactive credential (1–90 day expiry), separately activates it, lists metadata, and can revoke it.
- Secret handling: 256-bit random credential with `aionx_ag_` prefix; only SHA-256 digest is stored. Raw secret is returned once at issuance; list and later reads never return it.
- Scope: `payment_intents:create` only. Authentication denies inactive, expired, revoked, paused-agent, issuer-disabled, issuer-removed-from-organization, or insufficient-scope credentials.
- Runtime: `POST /v1/agent/payment-intents`; organization and agent identity are derived from the credential, not caller-supplied agent ID. The existing financial policy engine is applied. Audit event includes the agent identity.
- Authority boundary: no credential permission to approve/reject, configure policies, link wallets, sign XDR, broadcast, reconcile, or access wallet keys. Human approval and wallet-owner signing remain separate.
- Rate limiting: 60 requests/minute per credential in the current API process. This is process-local and must be replaced with shared atomic rate limiting before multi-instance/production scaling.
- Documentation: `docs/AGENT-CREDENTIAL-RUNTIME.md`; README now links the guide and the dedicated test command.

### Verification

Code commit `0db235bb2f6a24f2129615fdad0bb74a41b56de7` passed GitHub Actions run [52989485848](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52989485848):

- `identity`: PASS — Prisma client generation, TypeScript typecheck, identity tests and dedicated agent credential unit tests.
- `postgres-integration`: PASS — PostgreSQL 18 migration deploy, schema-to-migration diff, migration status, typecheck, governed-payment integration, agent credential issue → activate → authenticate → revoke lifecycle, and append-only audit trigger.

### Remaining release gates after this implementation

1. Wallet-link challenge lifecycle still needs full PostgreSQL coverage for one-time nonce consumption, signature verification, expiry, replay prevention, concurrency and rollback.
2. One witnessed end-to-end payment must prove credential → intent → policy → distinct human approval → wallet-owner signature → Stellar Testnet broadcast → Horizon verification → persisted reconciliation/audit evidence.
3. The API is not yet deployed at this tested code revision. Render's last confirmed live API deploy remains `d23fe396bab222d4f932579a30125fd475f1965b`; do not infer deployment from CI success.
4. The process-local rate limiter must be replaced before scaling beyond one API process. Independent security review and real customer/pilot validation remain external evidence gates.

**Updated release decision:** The machine-agent credential lifecycle and payment-intent-only API path are implemented and CI-verified on `main`. This does not close the wallet-link, witnessed end-to-end, Render deployment, distributed rate-limiting, independent review, or customer validation gates. AION X remains a Stellar Testnet demonstration, not a production financial service.


## SEP-53 wallet linking and linked-source policy gate — CI verified, 31 December 2026

This section supersedes the earlier note that wallet-link PostgreSQL coverage was still outstanding.

- Added the `WalletLinkChallenge` model and migration `20261231120000_wallet_link_challenges`, including a unique challenge-message digest.
- Added `ConnectedWallet` and PostgreSQL-backed `wallet_link_rate_limits` in migration `20261231130000_connected_wallets`.
- Implemented `WalletLinksService` and authenticated `/v1/wallet-links` endpoints for challenge creation, SEP-53 verification, listing and owner revocation.
- Challenges bind the user, organization, Testnet network, public address, canonical host, 256-bit nonce and five-minute expiry. Exact-message SHA-256 lookup, Ed25519 verification, one-time atomic consumption, serializable retries and append-only audit writes protect the link lifecycle.
- Shared PostgreSQL rate limits: five challenge creations/minute and ten verification attempts/minute per user/organization. This replaces the process-local limiter for wallet-link requests.
- Production fails closed unless `WALLET_LINK_DOMAIN` is configured as a canonical public hostname and its HTTPS origin is included in `CORS_ORIGINS`.
- The payment policy engine now rejects Stellar Testnet payment authorization unless the source address is a verified, non-revoked connected wallet in the same organization.
- Full Orbit demo includes the Varial SDK `signMessage` SEP-53 wallet-link flow and posts the signature to the authenticated API. Demo build passed at commit `d227fc93e7ae99c5c50a94deeda01b7128c81c27` ([run 52991737671](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991737671)). The default hosted Render API URL update also passed demo CI ([run 52991679620](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991679620)).

### Verification

GitHub Actions:
- [52992672584](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52992672584) — PASS: latest main API typecheck and full PostgreSQL 18 integration suite after adding linked-wallet revocation checks at payment-intent creation/idempotent retry, human approval and reconciliation.
- [52991756977](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991756977) — PASS: API typecheck, identity/policy/wallet/stellar tests, PostgreSQL 18 migration/schema drift checks, governed-payment integration, agent credential lifecycle, wallet-link integration/replay and database append-only audit trigger.
- [52991557109](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991557109) — PASS: first full API and PostgreSQL verification of wallet-link lifecycle and linked-source policy gate.
- [52991555095](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991555095) — PASS: accepts the publicAddress wallet-link request alias.
- [52991549264](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991549264) — PASS: returns publicAddress alias in wallet-link responses.
- [52991418454](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991418454) — PASS: canonical wallet-link domain configuration tests.

### Remaining live-release gates

1. Render API is live at commit `70a9ae3a1d76f3c4be5bccb612a856aed9b31ebb` (deploy `dep-dcr7d37lot8c73cp3f50`). PostgreSQL reports all 10 migrations applied, including the agent credential, wallet challenge and connected-wallet migrations. The newer `main` revision `1f7c17fd5eb95085489b567a7824b14f88750425` has passed CI but is not yet confirmed live on Render.
2. Render confirms the `WALLET_LINK_DOMAIN` environment key exists. Its value was not read. Verify in the Render dashboard that it is exactly `aion-x-full-orbit-demo.onrender.com` (hostname only) and that `CORS_ORIGINS` contains `https://aion-x-full-orbit-demo.onrender.com`; do not assume key presence proves correct values.
3. The Render demo service is still live from commit `47df56c55d81e81a630eff7eeb3bea2832b55454`. The configured branch `submission/full-orbit-final-ready` contains wallet-link UI code and its build passed in CI, but no newer Render demo deployment is confirmed. Auto-deploy is enabled; no manual deployment was triggered.
4. Read-only PostgreSQL checks after the API deployment found zero organizations, users, agents, wallets, spending policies, payment authorizations, agent credentials, wallet-link challenges, connected wallets and audit events. The migration added schema only; no business records were created or changed by this verification.
5. Latest `main` now checks that the linked source wallet remains verified at payment-intent creation (including idempotent retries), distinct human approval and reconciliation. This revocation-guard revision is CI-verified but not yet confirmed deployed on Render.
6. Witness iPhone/desktop Varial SEP-53 signing and return-to-app behavior. SEP-53 proves key possession, not a Stellar multisignature threshold.
7. Witness one full agent credential → payment intent → policy → distinct human approval → linked wallet-owner transaction signing → Stellar Testnet broadcast → Horizon verification → persisted reconciliation/audit workflow.
8. The agent credential rate limiter remains process-local (60/minute per credential); replace it with a shared atomic limiter before scaling beyond one API process. Wallet-link rate limiting is already database-backed.
9. Independent security review, legal/operational validation and real customer/pilot evidence remain external release gates.

**Updated release decision:** Wallet-link lifecycle, PostgreSQL replay/rollback coverage, Varial demo integration and the linked-source policy guard are implemented and CI-verified. They are not yet verified live on Render, and the complete witnessed agent-to-Horizon flow and external release gates remain open. AION X remains a Stellar Testnet demonstration, not a production financial service.


## Render deployment and wallet-revocation hardening — verified live, 31 December 2026

This update supersedes the earlier deployment-pending notes above.

### Final code verification

- Latest API code commit: `1f7c17fd5eb95085489b567a7824b14f88750425`.
- GitHub Actions [52992672584](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52992672584): PASS — API typecheck, identity/policy/wallet/Stellar unit tests, PostgreSQL 18 migrations and schema-drift checks, governed-payment integration, agent credential lifecycle, wallet-link replay tests, and database-enforced append-only audit trigger.
- Wallet-link revocation is rechecked before idempotent payment-intent reuse, before distinct human approval, and again before reconciliation commits. A revoked link blocks approval/reconciliation and cannot advance the payment state.
- Full Orbit demo build with Varial SEP-53 message-signing integration: PASS at `be6ff9635cabe00a7c34350b382347b098478598`.

### Render deployment

- API is LIVE on Render at `https://aion-x-api-knbr.onrender.com`, commit `1f7c17fd5eb95085489b567a7824b14f88750425`, deploy `dep-dcr7fsmgekts7392q87g`.
- Demo is LIVE at `https://aion-x-full-orbit-demo.onrender.com`, commit `be6ff9635cabe00a7c34350b382347b098478598`, deploy `dep-dcr7gi2vcj2c73ahu3p0`.
- API `WALLET_LINK_DOMAIN` configured as `aion-x-full-orbit-demo.onrender.com`; demo `VITE_AION_X_API_BASE_URL` configured to the hosted API.
- Render PostgreSQL: ten migrations applied; `AgentCredential`, `WalletLinkChallenge`, `ConnectedWallet` and `wallet_link_rate_limits` tables verified present.
- Read-only counts: zero organizations, users, agents, agent credentials, wallet challenges, connected wallets, payment authorizations and audit events. No business records or customer data were created or modified.

### Remaining proof and release gates

1. The live database is empty. Authenticated wallet linking and payment authorization have not been executed against real user/org records on Render.
2. Witness desktop and iPhone/mobile-wallet SEP-53 signing and return-to-app behavior.
3. Witness one complete credential → intent → policy → distinct human approval → verified linked wallet → wallet-owner transaction signature → Stellar Testnet broadcast → Horizon verification → persisted reconciliation/audit sequence.
4. Agent credential rate limiting remains process-local at 60/minute; replace it with a shared atomic limiter before running multiple API instances.
5. Review the two moderate npm audit findings reported during the static-site build.
6. Independent security review, legal/operational validation and real customer/pilot evidence remain outstanding.

**Release decision:** Wallet-link code, agent credential runtime, revocation enforcement, PostgreSQL migrations, API and demo deployments are now verified. This is still not production financial-service readiness: no live customer workflow has been witnessed, mobile compatibility is unverified, and the independent security/customer/legal gates remain open. AION X remains a Stellar Testnet demonstration.


## Final deployment read-back — 31 December 2026

The follow-up revocation-hardening commit is now CI-verified and deployed.

- Latest API commit `1f7c17fd5eb95085489b567a7824b14f88750425`: GitHub Actions [52992672584](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52992672584) completed successfully.
- Render API deploy `dep-dcr7fsmgekts7392q87g`: LIVE. Startup logs show Nest started successfully, ten migrations present with no pending migrations, and the wallet-link routes mapped exactly once.
- Render demo deploy `dep-dcr7gi2vcj2c73ahu3p0`: LIVE. It uses `VITE_AION_X_API_BASE_URL=https://aion-x-api-knbr.onrender.com/v1`.
- API `WALLET_LINK_DOMAIN` is configured. Render's environment-variable listing exposes key names only; the existing `CORS_ORIGINS` value was deliberately not read or overwritten. The runtime fails closed if the demo's HTTPS origin is not in that allowlist, so the allowlist must be confirmed in the Render dashboard before relying on live wallet-link requests.
- Read-only database verification after deployment: ten migrations applied; all four new tables present; all application record counts remain zero.

The deployment is live, but this does not establish that a wallet-link transaction or payment has been executed against production user records. The live database remains empty. The static-site build reported two moderate npm audit findings that need dependency review.


## First-owner onboarding deployed — 31 December 2026

The API had no registration endpoint and the Render database contained zero users and organizations, so the live demo could not authenticate an owner. A secure, one-time bootstrap was added and deployed.

- API endpoint: `POST /v1/bootstrap/owner`, mapped in Render startup logs.
- It is enabled only when `AION_X_BOOTSTRAP_SECRET` is configured with at least 32 random characters and both User and Organization tables are empty.
- It creates the first active user, organization, OWNER membership and audit event in one serializable transaction; password uses the existing scrypt hash.
- It is rate-limited, constant-time secret checked, and permanently closes once any user or organization exists.
- Full Orbit demo now includes a First-time Owner Setup panel and automatically attempts login after successful bootstrap.
- API CI [52993553578](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52993553578): PASS.
- Demo CI [52993529465](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52993529465): PASS.
- API Render deploy `dep-dcr7ikjl550s73ecuc2g`: LIVE.
- Demo Render deploy `dep-dcr7ilnlot8c73cpjjk0`: LIVE.

**User action still required:** `AION_X_BOOTSTRAP_SECRET` is not yet configured in Render. The first-owner panel will remain disabled until the owner sets a random secret of at least 32 characters in the API service's Render Environment, creates the first owner once, then removes the secret. The exact steps are in [docs/FIRST-OWNER-BOOTSTRAP.md](docs/FIRST-OWNER-BOOTSTRAP.md).

Read-only production database counts after deployment remain zero for organizations, users, agents, agent credentials, wallet challenges, connected wallets, payment authorizations and audit events. No production business records were created.
