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
