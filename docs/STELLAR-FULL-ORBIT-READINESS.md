# AION X — Stellar Hacks: Full Orbit 2026 Readiness

**Repository:** `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`  
**Target event:** Stellar Hacks: Full Orbit 2026  
**Submission deadline:** 29 December 2026  
**Owner:** Axis Ledger Lab Ltd  
**Status:** Readiness plan — not a claim of completed implementation or judging outcome.

This document maps AION X to the four published judging criteria. It deliberately separates verified evidence, implementation visible in source, and work that remains unverified.

## 1. Working product — 30 points

### Evidence currently available

- Public source repository and live demo.
- Stellar Testnet native XLM payment evidence:
  - 10 XLM: [Stellar Expert](https://stellar.expert/explorer/testnet/tx/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be)
  - 1 XLM: [Stellar Expert](https://stellar.expert/explorer/testnet/tx/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b)
- The recorded demonstrations were signed through a human-controlled wallet. They do not prove autonomous AI signing.
- The deployed demo and API have previously been found on different branches/versions. The API `main` branch does not expose every wallet-link/payment-authorization endpoint called by the demo.

### Required acceptance evidence

- [ ] A clean-clone setup succeeds using documented commands.
- [ ] API and demo point to compatible, explicitly identified commits/branches.
- [ ] Every endpoint used by the demo exists in the deployed API and has an integration test.
- [ ] Desktop wallet flow completes and its transaction is independently verified.
- [ ] WalletConnect mobile return-to-app flow completes on a real supported device.
- [ ] Demo failure states are understandable and do not falsely report success.
- [ ] README explains exactly what is live, mocked, incomplete, or human-operated.

**Release rule:** Do not claim the end-to-end wallet-link or payment-authorization path works until it has been exercised against the deployed compatible API. Do not describe a human-signed payment as an autonomous agent payment.

## 2. Innovation — 25 points

### Core differentiator to demonstrate

AION X should be presented as a governed payment execution layer for AI agents, not merely a wallet connection or a payment button:

1. An agent proposes a payment intent.
2. A deterministic policy layer evaluates the exact network, asset, recipient and amount.
3. A human or configured authority approves when required.
4. A separate signing boundary validates authorization before signing.
5. Stellar executes the transaction.
6. Independent network evidence verifies the result.
7. The internal ledger and audit trail reconcile the outcome.

### Required proof

- [ ] A working vertical slice demonstrates the above boundaries, with each implemented step labelled accurately.
- [ ] Policy decisions are deterministic, versioned and auditable.
- [ ] Approval is bound to the exact transaction parameters; edits invalidate prior approval.
- [ ] Agent/model processes never receive unrestricted private keys.
- [ ] README explains the difference between AION X and a basic wallet SDK, x402/MPP payment request, or direct Horizon submission.

Do not claim autonomous signing, smart-account delegation, Soroban contracts, x402 or MPP integration unless those features are implemented and demonstrated in the submitted code.

## 3. Market fit — 25 points

### Initial customer and use case

**Primary initial user:** developers and teams building AI agents that need controlled, auditable Stellar payments.

**Initial problem:** agent applications can generate payment instructions, but developers still need a reliable way to enforce permissions, obtain approvals, submit transactions and independently verify outcomes.

**Initial value proposition:** reduce the custom engineering required to add policy-governed, verifiable Stellar payment workflows to an agent application.

### Required proof

- [ ] One clear first customer profile and one narrow launch use case.
- [ ] A working developer journey from integration to verified Testnet payment.
- [ ] A short pricing hypothesis clearly labelled as a hypothesis, not validated revenue.
- [ ] At least one documented developer/user interview, pilot expression of interest, or other genuine demand evidence if available.
- [ ] A concise comparison against building directly with Stellar SDK/Horizon and existing agent-payment tools.
- [ ] A clear explanation of why a customer would adopt AION X rather than build the workflow themselves.

Do not invent customers, partnerships, adoption, revenue, market share or user testimonials.

## 4. Code quality — 20 points

### Existing positive signals

- NestJS API foundation and Prisma data model.
- Identity/MFA foundation.
- GitHub Actions checks on selected pull requests.
- PostgreSQL migration/integration work in a candidate pull request.
- Separate wallet-linking and WalletConnect implementation work in draft pull requests.

A successful CI run on a draft pull request is evidence about that tested commit only. It does not mean the code is merged, deployed, independently reviewed or production-ready.

### Required acceptance evidence

- [ ] Commit lockfiles and verify clean installation with `npm ci` in each applicable workspace.
- [ ] Run typecheck, build, unit tests and migration/integration tests from a clean checkout.
- [ ] Test tenant isolation and ownership boundaries.
- [ ] Test challenge expiry and one-time consumption.
- [ ] Test audit rollback and rate limiting against an isolated real PostgreSQL test database.
- [ ] Test invalid amounts, assets, networks, recipients and replayed requests.
- [ ] Review CORS and authentication abuse throttling.
- [ ] Review Prisma dependency overrides for upstream compatibility.
- [ ] Complete independent security review before any production promotion.
- [ ] Keep secrets out of the repository, README, screenshots and logs.

## Submission checklist

- [ ] Public repository contains the complete source and clear README.
- [ ] README contains product purpose, target user, current status and honest limitations.
- [ ] README has a tested **How to run** section, environment variable names (never secret values), and one verified demo start command.
- [ ] Live demo link is reachable and matches the documented backend.
- [ ] Stellar Testnet transaction hashes are included and independently viewable.
- [ ] Demo video, if supplied, shows the actual submitted build and does not imply unimplemented functionality.
- [ ] Submission claims are traceable to code, tests, deployment evidence or on-chain records.

## Release and safety boundary

This readiness work must not modify the production database, merge unverified wallet-linking/mobile-wallet changes, or promote AION X to production. Those actions remain blocked until the required PostgreSQL integration tests, live desktop/mobile wallet compatibility tests (including WalletConnect return-to-app), and independent security review are complete.

## Judge-facing positioning

> AION X is an early-stage, Stellar-based AI-agent wallet and payment infrastructure prototype. It includes a live demo and independently verifiable human-authorized Stellar Testnet payment demonstrations. Its engineering direction is to separate agent intent, policy authorization, signing, network execution and independent verification. Autonomous agent signing and full production-grade authorization workflows are not claimed as complete.

The score is determined by what judges can clone, run and verify from the submitted version. This document is a work plan, not a score guarantee.


## Technical candidate review — 27 December 2026

The following findings are based on the current contents and recorded CI evidence of the open draft pull requests. They do not imply merge, deployment or production approval.

### PR #23 — wallet identity API foundation

- Branch: `feat/aion-x-wallet-linking-api`, targeting `main`; PR remains Draft and GitHub reports it is not mergeable in its current state.
- The API module imports `WalletLinksModule`; the branch includes account authentication, organisation access, SEP-53 wallet-link challenge/verification/revocation, MFA controls, CORS allowlisting and login throttling.
- The PR records successful isolated PostgreSQL HTTP integration coverage for challenge persistence, wallet proof verification, replay/concurrency, expiry, organisation boundaries, rate limits and audit rollback.
- The PR also records successful identity and PostgreSQL CI on earlier identified code commits. A passing run must always be matched to the exact current head before merge; documentation-only follow-up commits do not revalidate later code changes.
- This API still does not implement payment authorization, a trusted spending-policy engine, approval orchestration, isolated signing, autonomous agent execution or backend payment reconciliation.
- Remaining gates: resolve merge conflicts, confirm CI on exact current head, lockfiles + `npm ci`, independent review and live wallet compatibility.

### PR #29 — Prisma transitive dependency audit candidate

- Branch: `chore/aion-x-prisma-transitive-audit-fix`, based on the wallet-link API branch; PR remains Draft.
- Recorded candidate CI reports zero npm audit vulnerabilities and passing Prisma validation, migrations, client generation, API build, identity tests and PostgreSQL integration tests on the tested candidate commit.
- It overrides `deepmerge-ts` to major version 8 and `effect` to 3.22.1 while keeping Prisma 6.19.3. This is tested compatibility evidence for covered paths, not confirmation that Prisma officially supports those overrides.
- No API or demo lockfile was found on the inspected branches. The candidate is not ready for merge until a genuine lockfile is generated and `npm ci` is validated, and the override strategy receives explicit technical review.

### PR #30 — WalletConnect mobile demo candidate

- Branch: `feat/aion-x-walletconnect-mobile-refresh-v5`, based on the wallet-link API branch; PR remains Draft.
- The candidate uses Stellar Wallets Kit / WalletConnect v2 for mobile, retains the desktop Varial extension path, restricts the wallet connection to Stellar Testnet, and requires explicit human wallet approval for payment signing.
- Recorded GitHub Actions evidence confirms a TypeScript/Vite production build on the tested candidate commit. A build pass does not verify a live WalletConnect session, signing, or return-to-app behavior on a real iPhone.
- The mobile demo still uses browser-local payment checks. It does not call a backend payment authorization or reconciliation service.
- No demo lockfile was found. Generate a genuine lockfile and validate with `npm ci`; complete real desktop/iPhone wallet tests and independent security review before merge.

### Required integration order

1. Resolve and review the wallet-link API candidate (#23) against `main`; do not merge while GitHub reports conflicts or until exact-head CI and security gates pass.
2. Review the dependency candidate (#29) on top of the accepted API code; validate lockfile, `npm ci`, and transitive override compatibility.
3. Review the mobile demo candidate (#30) against the accepted API base; validate lockfile, clean build, configured WalletConnect project ID, and real desktop/iPhone return-to-app and signing.
4. Only after these gates pass, prepare a coordinated release and separately approve Render deployment. Do not touch the production database during these steps.

**Deployment reality:** the currently deployed demo/API were previously observed on different branches/versions. These candidate branches are not automatically live. Do not claim the public demo exercises the latest wallet-link API until the deployed services are deliberately aligned and re-tested.


## Revalidation of candidate PR heads — 27 December 2026

A fresh GitHub metadata and workflow lookup was performed after the prior review.

| PR | Current head | Base | Current-head workflow evidence | Current state |
|---|---|---|---|---|
| #23 wallet-link API | `49aa009c19b87d35abf5540529b6b88c8f41a47a` | `main` | No workflow runs returned for this exact head | Draft; GitHub reports not mergeable |
| #29 Prisma audit candidate | `2d4ccf111d1dda8c4be6890ccbd332d004a439ca` | wallet-link API head `14012b6b85eeb7299c1bee4c410f5241a4962d29` | Identity and PostgreSQL integration workflows both SUCCESS on exact head | Draft; mergeable |
| #30 WalletConnect demo | `872d053e03886c663f06a3d6b5b6dd4c5248a060` | wallet-link API commit `af23e6816c13517644103040691273175f65716e` | Demo build SUCCESS on exact head | Draft; mergeable |

Important interpretation:

- PR #23's description records earlier successful PostgreSQL integration and identity workflows on specific earlier code commits, but no workflow run was returned for its current head. Treat the current head as requiring fresh CI, not as currently green.
- PR #29's exact-head CI success validates its dependency experiment on its own base. It does not independently validate the entire API branch current head unless the base relationship is confirmed and the relevant code is unchanged.
- PR #30's exact-head success proves the demo production build only. Its base is an earlier API branch commit than the current API base identified in PR #29; rebase/port and rerun the build after the API base is accepted.
- PR #23 currently reports `mergeable: false`; inspect and resolve the conflict before any merge attempt.

The prior integration sequence is therefore updated: first resolve and freshly validate PR #23; then rebase/revalidate PR #29 on the accepted API commit; then rebase/revalidate PR #30 on that same accepted API base and complete live wallet tests. No merge, deployment or production database action is authorized by this readiness document.
