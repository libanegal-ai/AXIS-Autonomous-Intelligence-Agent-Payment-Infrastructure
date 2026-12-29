# AION X — Working Product: 28/30 Acceptance Plan

**Purpose:** define the evidence required for a judge-defensible 28/30 in the Stellar Hacks Working Product category. This is an acceptance target, not a claim that the score has already been achieved.

## Current implementation evidence

The integration branch contains:
- Browser demo for Stellar Testnet and native XLM.
- Varial wallet connection and wallet-owner signature request.
- Local demo guardrails: valid Stellar destination, source/destination separation, positive amount capped at 1 XLM, Testnet network, fee ceiling and native XLM only.
- Optional authenticated AION X API integration for organization selection and agent-scoped payment authorization.
- Signed-XDR verification for source, destination, amount, asset, network, fee, signature presence and transaction hash consistency before submission.
- Horizon transaction and payment-operation read-back checks.
- Backend reconciliation request after successful Horizon verification when API authorization was used.
- CI coverage for API policy, wallet, Stellar, signing, XDR and custody boundaries, plus PostgreSQL governed-payment persistence, idempotency, distinct approver and audit-chain checks.
- Separate Full Orbit Demo CI build.

These are repository and CI facts. They do not establish that the current Render deployment is running this branch or that the public demo has passed a clean end-to-end judge session.

## Working Product scoring rubric (30 points)

| Evidence area | Points | Acceptance evidence |
|---|---:|---|
| Judge can open and use the live demo | 4 | Public Render demo responds, correct commit is deployed, no broken API connection |
| Wallet connection and network safety | 4 | Varial connection works; wallet address is checked on Stellar Testnet; wrong network and invalid address are blocked |
| Agent intent and policy enforcement | 5 | Active agent creates intent; organization, source wallet, destination, amount, asset and network are bound to authorization; limits and allowlists are enforced server-side |
| Independent human approval | 4 | Approval threshold produces pending state; requester cannot approve own request; distinct authorized approver decision persists |
| Wallet-owner signing and transaction integrity | 4 | Human reviews and signs; signed XDR is revalidated against exact approved intent; no private key enters AION X |
| Broadcast and independent verification | 4 | Horizon submission is followed by transaction and payment-operation read-back; hash, success, ledger, source, destination, amount and native asset match |
| Persistence, audit and reproducibility | 3 | PostgreSQL migration applied to intended environment; persisted authorization and audit evidence; clean judge runbook can be repeated |
| Security/error handling and product polish | 2 | Denials are visible, no false success, secrets are not exposed, mobile/desktop flow is documented |
| **Total** | **30** | |

## Evidence gates required before claiming 28/30

### Gate A — Correct Render deployment
- [ ] Confirm the Full Orbit static service exists in the connected Render workspace.
- [ ] Deploy the reviewed integration commit to Render, not an older main build.
- [ ] Confirm the API service is deployed from the reviewed commit and serves /v1/health.
- [ ] Configure the demo to use the HTTPS Render API origin and exact CORS allowlist.
- [ ] Capture deployment IDs, commit SHA, timestamps and successful public health checks.

### Gate B — Live database readiness
- [ ] Independently review the complete Prisma migration sequence, tenant relationships and audit-chain guard.
- [ ] Complete a backup/restore rehearsal using a supported Render method.
- [ ] Obtain explicit release approval before applying migrations to the live database.
- [ ] Apply only the checked-in migration history with prisma migrate deploy; never use destructive db push.
- [ ] Verify expected application tables, indexes, constraints and _prisma_migrations.
- [ ] Run authenticated persistence and audit verification against the live API.

### Gate C — Full governed payment walkthrough
Use a dedicated disposable Testnet organization, agent, policy and wallet. Do not use production funds.
1. Sign in to the AION X API with an authorized operator.
2. Select the correct organization and an ACTIVE agent.
3. Connect a Varial wallet on Stellar Testnet.
4. Submit a native-XLM payment intent to an allowlisted Testnet recipient.
5. Demonstrate an amount above policy limit is blocked.
6. Demonstrate an unallowlisted recipient or wrong network is blocked.
7. Demonstrate the requester cannot approve their own request.
8. Approve using a separate authorized human account.
9. Continue the authorized intent and review the exact payment in Varial.
10. Sign with the wallet; confirm the wallet seed/private key is never requested by AION X.
11. Verify signed XDR still matches source, destination, amount, asset, network, fee and transaction hash.
12. Submit to Stellar Testnet and independently read back the transaction and payment operation from Horizon.
13. Confirm backend reconciliation changes authorization to EXECUTED and stores the verified transaction reference.
14. Capture screenshots/log references and the complete transaction hash, ledger and timestamp.

### Gate D — Reproducibility and compatibility
- [ ] Repeat the full flow from a clean browser session.
- [ ] Repeat on desktop and a supported mobile browser/wallet path.
- [ ] Record browser, OS, wallet version, network, result and limitations.
- [ ] Confirm rejected, expired, duplicate and interrupted requests do not produce false success.
- [ ] Confirm API/database outage fails closed when server-side authorization is required.
- [ ] Have an independent reviewer reproduce the judge flow from this runbook.

## Release safety rules
- Keep agent credentials limited to payment-intent creation; they must never approve, sign, broadcast, reconcile or access wallet keys.
- Preserve distinct human approval and requester-self-approval prohibition.
- Preserve append-only audit protections and the legacy audit migration guard.
- Never expose database URLs, passwords, API tokens, wallet seeds, recovery codes or deploy hooks.
- Do not claim production readiness: this acceptance target is for a controlled Stellar Testnet demonstration.
- Do not count a CI pass, Render process status, wallet prompt or submission response as proof of a verified end-to-end payment.

## Current status at the time this plan was added
- CI migration and governed-payment tests: PASS on disposable PostgreSQL 18.
- Full Orbit demo build CI: PASS.
- Render API process: observed live, but still on main.
- Render PostgreSQL: reachable, but previously observed with zero application tables.
- PR #71: Draft; integration branch is not yet promoted.
- Live Full Orbit Render service: not independently confirmed in the currently connected workspace.
- Live governed-payment walkthrough, independent review, backup/restore rehearsal and desktop/mobile acceptance: outstanding.

**Scoring rule:** award 28/30 only after the live judge flow passes Gates A–D with reproducible evidence. Until then, report the Working Product score as provisional and below the 28-point target.