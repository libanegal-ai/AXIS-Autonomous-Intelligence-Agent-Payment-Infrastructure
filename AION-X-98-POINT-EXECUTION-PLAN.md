# AION X — 98-Point Execution and Evidence Plan

**Project:** AION X — AI Agent Wallet & Payment Infrastructure  
**Owner:** Axis Ledger Lab Ltd  
**Hackathon:** Stellar Hacks: Full Orbit  
**Scope:** Stellar Testnet, native XLM only

## Security principle

> AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

This document is an execution target, not a claim that 98/100 has already been achieved. A judge should award points only for reproducible behavior and inspectable evidence.

## Current verified implementation evidence

The consolidated implementation is in PR #81, currently a draft and not merged to main. Its recorded validation at code head `36456034225c1d28d8ac68a19f73556b6d83c4d9` includes:

- API identity, authentication, agent, policy, wallet and Stellar boundary checks.
- PostgreSQL migration deployment and Prisma schema validation.
- Governed-payment PostgreSQL integration tests, including credential-issuer separation.
- Database-enforced append-only audit trigger verification.
- Signed-XDR verification and wallet-signed Testnet execution tests.
- Demo TypeScript check and Vite production build.

Recorded GitHub Actions:
- [API CI](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52846869864)
- [Demo CI](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52846869962)

PR dependencies and status:
- [PR #78 — Agent Management](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/78) is the base of PR #81 and must be reviewed before PR #81 can land.
- [PR #81 — Agent Credentials and Payment Intents](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/81) remains draft and unmerged.
- PRs #75, #79 and #80 were ported into PR #81 and are marked superseded; do not merge them separately.

## Scoring target (100 points)

| Judging area | Weight | Target | Evidence required |
|---|---:|---:|---|
| Working Product | 30 | 29 | Reproducible clean-clone demo; full agent-to-Horizon workflow; wallet signing; failure/retry behavior; screenshots and transaction evidence |
| Innovation | 25 | 24 | Demonstrate least-privilege agent credentials, distinct human approval, policy enforcement, auditable execution and independent reconciliation |
| Market Fit | 25 | 23 | Clear target customer, quantified pain, competitor differentiation, customer interviews or pilot evidence, credible business model |
| Code Quality | 20 | 20 | Passing CI, migrations, integration tests, threat model, security review, operational docs and maintainable architecture |
| **Total target** | **100** | **96** | Target is aspirational; score only what is demonstrated |

A 98-point outcome requires the remaining evidence to be exceptional; no score is guaranteed.

## P0 — release-blocking work

- [ ] Review and merge PR #78 only after its checks and migration safety are confirmed.
- [ ] Rebase/retarget PR #81 onto the approved base and rerun all required checks.
- [ ] Keep production database and main protected until review gates pass.
- [ ] Complete a witnessed end-to-end flow: agent credential → payment intent → policy decision → distinct human approval → wallet-owner signature → API submission → Horizon verification and reconciliation.
- [ ] Capture the transaction hash, ledger, timestamp, network, source/destination, asset and amount. Redact secrets and personal data.
- [ ] Verify negative paths: expired/revoked credential, paused agent, over-limit payment, wrong network/asset, self-approval, issuer self-approval, altered XDR, duplicate idempotency key, replayed MFA and reconciliation-pending state.
- [ ] Obtain independent security review and record findings, remediation commits and retest results.
- [ ] Run a clean-clone judge walkthrough on a fresh environment.

## P1 — product and operational readiness

- [ ] Ensure the demo never stores raw agent credentials beyond the one-time reveal and clears them after use.
- [ ] Verify organization isolation for every agent, credential, intent and audit endpoint.
- [ ] Confirm append-only audit integrity and deterministic verification output.
- [ ] Confirm rate limits work across multiple API instances using PostgreSQL-backed state.
- [ ] Confirm wallet connection and return-to-app behavior on supported desktop and mobile devices; retain previously reported iPhone connection evidence without presenting it as proof of a new end-to-end payment.
- [ ] Add health/readiness checks, structured redacted logs, safe error responses and operational runbooks.
- [ ] Use Render for hosting; remove Vercel-specific deployment coupling. Do not claim removal until repository and connected deployment configuration are verified.

## P2 — market proof and judge experience

- [ ] Define initial buyer: fintechs, treasury teams and businesses operating controlled AI procurement/payment workflows.
- [ ] Document the current manual approval/reconciliation pain and how AION X reduces unauthorized agent actions.
- [ ] Conduct and record customer discovery; do not invent quotes, pilots, LOIs or revenue.
- [ ] Provide a 3–5 minute judge path with seeded test data and clear expected outcomes.
- [ ] Publish architecture, trust boundaries, API examples, threat model, test instructions and limitations.
- [ ] Keep all unsupported networks, assets, custody and production claims explicitly marked as future work.

## Mandatory scope and safety boundaries

- Stellar Testnet only; native XLM only in the implemented demo.
- No Mainnet, production custody, or live customer-fund claims.
- Agent credentials may create payment intents only. They cannot approve, link wallets, sign, execute, broadcast, reconcile or access wallet keys.
- Wallet owners sign locally; the API verifies and submits only already-signed envelopes.
- A different authorized human must approve an agent-created request; the credential issuer cannot approve or reject that request.
- Future USDC or other chains require separate technical, issuer, security and legal validation.

## Judge evidence index

Maintain links to:
1. Repository commit and PRs.
2. CI run URLs and passing job summaries.
3. Migration and PostgreSQL integration test output.
4. Security review report and remediation evidence.
5. Clean-clone judge walkthrough recording.
6. Stellar Testnet transaction records and Horizon verification.
7. Customer discovery notes and any validated pilot evidence.

**Release rule:** if an item is not linked to reproducible evidence, mark it incomplete. Do not convert a planned item into a completed claim.
