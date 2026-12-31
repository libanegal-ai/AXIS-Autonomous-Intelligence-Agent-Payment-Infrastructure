# AION X
### Governed AI Agent Payments & Financial Infrastructure

> Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

<p align="center"><strong>Developed by Axis Ledger Lab Ltd</strong></p>

---

## How to run

AI agent payments on Stellar Testnet, built around **Agent Wallet with Real Limits** (`@stellar/varial-sdk` `7.0.0` + `@stellar/stellar-sdk` `17.5.0`).

> **Naming clarification:** **AION X** is developed by *Axis Ledger Lab Ltd* and is **not** the separate Stellar ecosystem DeFi protocol named `AXIS`.

### Who it is for

Developers integrating AI agents and finance/treasury operators who need agents to prepare payment requests without holding private keys or unilateral authority to move funds.

### Core flow

`Agent → Policy → Human Approval → Wallet Signing → Stellar → Horizon Verification → Reconciliation`

*(Full agent-to-Horizon live witnessed demo remains an open release gate; individual modules and unit/integration checks are verified below.)*

### Start the demo in one command

```bash
cd apps/demo && npm ci && npm run dev
```

No secrets are required for the demo UI. Open the local URL printed by Vite.

### Run API validation, build, and tests

```bash
cd apps/api && npm ci && DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma validate && DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma generate && npm run typecheck && npm run build && npm run test:identity && npm run test:policy && npm run test:wallet && npm run test:stellar && npm run test:signing && npm run test:xdr && npm run test:custody
```

### Environment variables (API only, no secrets committed)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Disposable PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST:5432/aion_x?schema=public`) |
| `MFA_ENCRYPTION_KEY` | Locally generated 32-byte base64 key for encrypting TOTP secrets |
| `CORS_ORIGINS` | Allowed browser origins (default `http://localhost:5173`) |
| `PORT` | HTTP server port (default `3000`) |

See [AGENTS.md](AGENTS.md) for the judge/automation quick reference and [docs/DORAHACKS-SUBMISSION-COPY.md](docs/DORAHACKS-SUBMISSION-COPY.md) for the aligned Full Orbit summary.

### Render deployment status (updated `2026-12-29T19:51Z`)

- **Full Orbit demo (`apps/demo`):** https://aion-x-full-orbit-demo.onrender.com — Render reports the deployment as `live` from branch `submission/full-orbit-final-ready`.
- **API health:** https://aion-x-api-knbr.onrender.com/v1/health — the current API service remains deployed from `main`; the governed-payment integration branch has not yet been promoted to it.
- **Verification boundary:** Render's `live` deployment state is not a browser-level smoke test or proof of the complete agent-to-Horizon workflow. A clean judge-session walkthrough remains open.

### '26 Mixtape alignment

- **Primary (`🟡 Medium`):** *Agent wallet with real limits* — per-tx/daily/monthly limits, allowlists, emergency freeze, non-self-approval, XDR verification, atomic audit hash chain, and 7-decimal Horizon reconciliation.
- **2026 ecosystem (*Wider reach: Freighter → Varial*):** `apps/demo` uses **`@stellar/varial-sdk` `7.0.0`**.
- **Roadmap only (not claimed as built):** x402/MPP live settlement, Soroban smart accounts, USDC/Mainnet, cross-chain treasury, Confidential Tokens.

### Verification status (honest scope)

| Part | Status | Evidence |
|---|---|---|
| Identity, MFA, RBAC, rate limiting & atomic audit chain | Implemented & unit-tested | `apps/api/src/identity/` (`test:identity` PASS) |
| Policy engine, approval separation & 7-decimal Horizon reconciliation | Implemented & unit-tested | `apps/api/src/financial-policy/` (`test:policy` PASS) |
| Wallet, Stellar SDK, XDR verifier & custody boundary | Implemented & unit-tested | `apps/api/src/wallet/`, `src/stellar/`, `src/signing/` |
| Demo UI (`@stellar/varial-sdk` `7.0.0`) | Builds cleanly & HTTP 200 live | `apps/demo/` (`npm run build` PASS) |
| Stellar Testnet payment hashes | **23 reported: 12 Horizon-verified + 11 owner-reported pending re-check (`3,143 XLM` verified subtotal)** | [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) |
| Dependency audit | `apps/api`: **`0 vulnerabilities`** · `apps/demo`: **`0 high`** | `npm audit` (2 moderate in `semver` via `@stellar/varial-sdk`) |
| Single witnessed agent-to-Horizon live run, wallet device matrix, documented evidence for 4 owner-reported customers, and signed independent security review | **Open release gates** | Not yet claimed |

### Limitations

- Stellar Testnet and native XLM only.
- The 12 independently verified Testnet transfers prove on-chain settlement, not by themselves autonomous agent initiation or end-to-end governed execution.
- No production readiness, Mainnet custody, customer validation, regulatory approval, or independent security certification is claimed.

---

## Project summary for judges

See the concise [AION X project summary](docs/AION-X-PROJECT-SUMMARY.md) for the problem, target users, governed payment workflow, current evidence, unfinished release gates, demo status and security scope.

## Full Orbit judge quick links

- **Public source repository:** this GitHub repository.
- **Live Render demo:** https://aion-x-full-orbit-demo.onrender.com
- **Render API health endpoint:** https://aion-x-api-knbr.onrender.com/v1/health
- **Judge walkthrough:** [AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)
- **Consolidated Testnet evidence:** [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md)

**23 Stellar Testnet transactions are now recorded:** 12 independently Horizon-verified payments totalling 3,143.0000000 XLM, plus 11 owner-reported successful transactions (#13–#23) awaiting independent Horizon re-check; their amounts are not included in the verified subtotal. The owner reports four customers; this count is not yet independently validated. See the [customer validation register](docs/evidence/CUSTOMER-VALIDATION-REGISTER.md) for the evidence status and records still required. The Full Orbit static demo was deployed to Render at `2026-12-29T19:51:00Z`; see [docs/RENDER-HOSTING-DEPLOYMENT.md](docs/RENDER-HOSTING-DEPLOYMENT.md) for the current service record and verification boundaries. See [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) for the exact transaction evidence.

## Overview

AION X is a proposed financial infrastructure platform centred on an **Agent Wallet with Real Limits**. It connects AI agents, human authorization, digital wallets and verifiable blockchain payment workflows. Agents may prepare and coordinate payment requests, while explicit policies and wallet-owner authorization govern whether funds can move.

AION X is not intended to give AI models unrestricted control of funds or private keys. The core principle is:

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

## Official product framework

AION X is organised around five official product pillars:

1. **AION Agent Wallet** — agent identity, wallet connectivity, spending controls, approved recipients and human authorization.
2. **AION Payment Infrastructure** — payment orchestration, Stellar integration, transaction verification and future protocol adapters.
3. **AION Payments Intelligence** — payment dashboard, transaction indexing, analytics and audit evidence.
4. **AION Treasury & Cross-chain** — treasury workflows, validated stablecoin support and future cross-chain orchestration.
5. **AION Trust & Security** — identity, deterministic policy enforcement, risk controls, key isolation and security governance.

The primary product direction is **Medium — Agent Wallet with Real Limits**, aligned with the DoraHacks 2026 Inspiration Ideas. The Mild, Spicy and Wild levels are staged roadmap directions, not claims that every capability is implemented or mandatory for the hackathon.

## Product direction

- **AION Wallet** — wallet abstraction and account connectivity.
- **AION Pay** — payment initiation, orchestration and settlement tracking.
- **AION Agents** — agent identity, runtime and multi-agent workflows.
- **AION Connect** — APIs, SDKs, webhooks and external integrations.
- **AION Sentinel** — risk checks, policy enforcement and security monitoring.
- **AION Treasury** — balances, treasury workflows and reconciliation.
- **AION Commerce** — merchant and machine-to-machine payment workflows.
- **AION Intelligence** — financial analytics, simulation and decision support.

These are proposed product surfaces, not a claim that each surface is already implemented.

## Proposed architecture

AION X is organised around twelve logical layers:

1. Global Experience
2. Agent Identity & Access
3. API & Protocol Gateway
4. Wallet & Key Infrastructure
5. Payment Orchestration
6. AI Agent Intelligence
7. Financial Policy & Governance
8. Security & Risk Intelligence
9. Blockchain Connectivity
10. Settlement & Liquidity
11. Data, Evidence & Analytics
12. Infrastructure & Observability

The design groups capabilities into logical modules. It does not require a separate microservice for every engine; the initial implementation should favour a modular monolith with clear boundaries and extract services only when scale, isolation or operational needs justify it.

## Initial network and asset direction

- **Initial network target:** Stellar.
- **Initial environment:** Stellar Testnet for development and validation.
- **Implemented demonstration asset:** native XLM on Stellar Testnet.
- **Future asset direction:** USDC, subject to supported network issuance, issuer requirements and technical/legal validation.
- **Smart contracts:** Soroban where a contract is required and justified.
- **Future network research:** Ethereum and Solana; no production support is implied.

## Recorded Stellar Testnet payment demonstrations

**Current evidence count:** **23 reported transactions**: 12 independently Horizon-verified native XLM payments (3,143.0000000 XLM known subtotal) plus 11 owner-reported successful transactions (#13–#23) awaiting independent Horizon re-check. Their amounts were not supplied and are excluded from the subtotal. The owner reports four customers; customer-level evidence remains to be documented. See [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) and [transaction #13](docs/evidence/STELLAR-TESTNET-TRANSACTION-2DBC0B96.md) [transaction #14](docs/evidence/STELLAR-TESTNET-TRANSACTION-38D5EF54.md) and [transaction #15](docs/evidence/STELLAR-TESTNET-TRANSACTION-4AE75316.md), [transaction #16](docs/evidence/STELLAR-TESTNET-TRANSACTION-8702A155.md) and [transaction #17](docs/evidence/STELLAR-TESTNET-TRANSACTION-C0DDAF2E.md) and [transaction #18](docs/evidence/STELLAR-TESTNET-TRANSACTION-D3BAE431.md) and [transaction #19](docs/evidence/STELLAR-TESTNET-TRANSACTION-BA2235EF.md) and [transaction #20](docs/evidence/STELLAR-TESTNET-TRANSACTION-44174D6F.md) and [transaction #21](docs/evidence/STELLAR-TESTNET-TRANSACTION-0301A746.md).

### 10 XLM native payment

A successful **10 XLM native payment on Stellar Testnet** was signed through a human-controlled wallet and independently verified using Stellar Horizon.

| Evidence | Recorded value |
|---|---|
| Network | Stellar Testnet |
| Asset | Native XLM |
| Amount | 10.0000000 XLM |
| Operation | Payment |
| Transaction status | Successful |
| Ledger | 6470858 |
| Timestamp | 2026-12-27 13:25:50 UTC |
| Transaction hash | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` |

**Independent verification:** [View the 10 XLM transaction on Stellar Horizon](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be).

### 1 XLM native payment

A second successful **1 XLM native payment on Stellar Testnet** is documented in the repository's transaction evidence record. The amount is recorded from the user's confirmation; the transaction metadata independently identifies the successful Testnet transaction.

| Evidence | Recorded value |
|---|---|
| Network | Stellar Testnet |
| Asset / operation | Native XLM / Payment |
| Amount | 1 XLM (user-confirmed) |
| Transaction status | Successful |
| Ledger | 6473392 |
| Timestamp | 2026-12-27 16:57:00 UTC |
| Source account | `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL` |
| Charged fee | 0.00001 XLM |
| Transaction hash | `95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b` |

**Independent verification:** [View the 1 XLM transaction on Stellar Expert](https://stellar.expert/explorer/testnet/tx/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) · [View on Stellar Horizon](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b).

**Detailed evidence record:** [STELLAR-TESTNET-TRANSACTION-95770F22.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-95770F22.md).

### Additional 1 XLM native payment — owner-reported evidence

A third exact transaction hash is available from the project owner's supplied evidence.

| Evidence | Recorded value |
|---|---|
| Network | Stellar Testnet |
| Asset / amount | Native XLM / 1 XLM (owner-reported) |
| Transaction status | Successful (owner-reported) |
| Ledger | 6475229 |
| Timestamp | 2026-12-27 19:30:05 UTC |
| Source account | `GAVZ…JAUQFL` (abbreviated in supplied evidence) |
| Destination | Binance deposit account `GABF…` (abbreviated in supplied evidence) |
| Transaction hash | `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650` |

**Explorer reference:** [View the transaction on Stellar Horizon](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650).

**Evidence status:** This record is transcribed from project-owner-supplied evidence. The Horizon endpoint could not be independently queried during this documentation update, so it is labelled owner-reported rather than freshly network-verified.

### Three additional recovered Stellar Testnet transactions

The following exact hashes were recovered from earlier project records and added to the consolidated evidence index. They are labelled owner-reported where fresh independent verification has not been performed in this update.

| Evidence | Amount | Status | Ledger | Processed (UTC) | Transaction |
|---|---:|---|---:|---|---|
| Transaction 4 | 10.0000000 XLM | Verified (`successful: true`) | 6475275 | 2026-12-27 19:33:55 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| Transaction 5 | 10.0000000 XLM | Verified (`successful: true`) | 6475293 | 2026-12-27 19:35:25 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| Transaction 6 | 10.0000000 XLM | Verified (`successful: true`) | 6447384 | 2026-12-26 04:49:40 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |

**Evidence status:** All 12 transaction hashes (`#1`–`#12`) — including `#4`–`#6` above and recovered hashes `#9` and `#10` — were independently verified on Stellar Horizon Testnet at `2026-12-29T18:23:00Z`. See [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) for the complete table.

**Scope clarification:** These records document successful payments reported or previously verified on Stellar Testnet; see the evidence index for per-transaction evidence labels. They do not demonstrate autonomous AI-agent signing, unrestricted agent control of funds, or production payment readiness. They do not constitute a security audit, certification or regulatory approval.

## Transaction lifecycle

```text
Agent intent
    -> Agent identity and permission check
    -> Payment request validation
    -> Policy evaluation and risk assessment
    -> Human approval when required
    -> Independent authorization at signing boundary
    -> Secure signing and network submission
    -> Independent on-chain verification
    -> Ledger posting and reconciliation
    -> Immutable audit evidence
```

Transaction states must distinguish request creation, authorization, submission, confirmation and reconciliation. A submitted transaction is not necessarily confirmed; a confirmed on-chain transaction is not necessarily reconciled in the internal ledger.

## Security principles

- AI model processes must not receive unrestricted private-key access.
- Signing must occur behind an independently enforced authorization boundary.
- Apply least privilege, scoped agent permissions and organisation-level isolation.
- Support idempotency to prevent duplicate payment execution.
- Use configurable spending limits, recipient allowlists, velocity controls and approval thresholds.
- Provide emergency revocation/freeze procedures and auditable administrative actions.
- Validate webhook signatures and protect against replay.
- Encrypt secrets and sensitive data; never place signing secrets in prompts or ordinary logs.
- Reconcile internal ledger entries against authoritative network evidence.

Wallet custody choices (non-custodial, custodial or hybrid) require a deliberate product and legal decision before production deployment.

## Proposed technology direction

| Area | Proposed technology |
|---|---|
| Web application | Next.js, React, TypeScript |
| API/backend | Node.js, NestJS |
| Primary database | PostgreSQL |
| Cache and jobs | Redis |
| Event streaming | Kafka-compatible platform when justified |
| Object storage | S3-compatible storage |
| AI integration | Model-agnostic provider adapters |
| Blockchain | Stellar initially |
| Smart contracts | Soroban where required |
| Key protection | MPC/HSM or equivalent controls where appropriate |
| Runtime | Docker; Kubernetes only when operationally justified |
| Observability | OpenTelemetry |
| API specification | OpenAPI |

## Development roadmap — DoraHacks alignment

- **🟢 Mild — reliable foundations:** wallet connection, ownership proof, human-controlled Stellar Testnet payments, independent verification and repeatable developer setup.
- **🟡 Medium — core product:** agent-originated payment intents, deterministic policy checks, enforceable spending limits, merchant allowlists, human approval, wallet-owner signing, audit trail and end-to-end tests.
- **🟠 Spicy — advanced security:** stronger risk intelligence, advanced account/signing research, privacy controls and more sophisticated payment indexing.
- **🔴 Wild — financial network expansion:** governed cross-chain treasury and streaming/per-token AI payments, subject to implementation, independent security review and legal assessment.

These levels are planning categories, not a claim that the listed future capabilities are currently available.

## Hosting and deployment

Render is the selected hosting platform. Existing API and demo services are hosted on Render; see [Render Hosting & Deployment](docs/RENDER-HOSTING-DEPLOYMENT.md) for the observed service configuration, branch cautions, verification boundaries and remaining release gates. Existing hosted services do not by themselves establish production readiness.

## Repository documentation

- [Canonical Product Strategy & DoraHacks Alignment](docs/AION-X-CANONICAL-PRODUCT-STRATEGY.md)
- [Stellar Hacks 2026 Official Rules Alignment Checklist](docs/STELLAR-HACKS-2026-RULES-ALIGNMENT.md)
- [API Local Quickstart](docs/API-LOCAL-QUICKSTART.md)
- [Technical Engineering Blueprint v2.0](docs/AION-X-TECHNICAL-ENGINEERING-BLUEPRINT.md)
- [Full Orbit consolidated Stellar Testnet evidence](AION-X-TESTNET-EVIDENCE.md)
- [Full Orbit judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)
- [Stellar Testnet transaction evidence index](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md)
- [Stellar Testnet 1 XLM transaction evidence](docs/evidence/STELLAR-TESTNET-TRANSACTION-95770F22.md)

## Project status and evidence discipline

**Status: Active development and Testnet demonstration.** The repository contains a working human-governed Stellar Testnet payment path and a scoped agent-credential/payment-intent API path. The payment evidence records are separate from proof of the complete governed agent workflow. Live device compatibility, clean-clone judge walkthrough, customer validation/pilot and independent security review remain release-evidence gates.

This repository contains both implemented components and proposed roadmap capabilities. A capability must not be described as implemented, tested, secure, compliant or production-ready until the corresponding code, tests, operational evidence and independent reviews exist. Agent credentials are least-privilege: an agent may create a payment intent but cannot approve, sign, broadcast, reconcile or access wallet keys. Human authorization and wallet-owner signing remain separate trust boundaries. No certification, regulatory approval, custody authorisation or security audit is claimed by this documentation.

## Organisation

**Axis Ledger Lab Ltd**  
**Project:** AION X  
**Category:** AI Agents · Financial Infrastructure · Blockchain Payments

---

<p align="center"><strong>AION X</strong><br/>Intelligence That Acts.<br/>Payments That Verify.<br/>Infrastructure That Scales.</p>


### Latest transaction evidence — #22

- Status: Successful (owner-reported; Horizon re-check pending)
- Ledger: 6542339 · Processed: 2026-12-31 16:42:37 UTC
- Source: `GAVZAL…JAUQFL` · Sequence: `27690551805476891`
- Size: 216 bytes · Max fee / fee charged: 0.00001 XLM
- Valid before: 2026-12-31 16:45:27 UTC
- Amount/destination/operation not supplied.
- Hash: [`0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25`](https://stellar.expert/explorer/testnet/tx/0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25)
- Detailed evidence: [STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md)


### Latest transaction evidence — #23

- Status: Successful (owner-reported; Horizon re-check pending)
- Ledger: 6542362 · Processed: 2026-12-31 16:44:32 UTC
- Source: `GAVZAL…JAUQFL` · Sequence: `27690551805476892`
- Size: 216 bytes · Max fee / fee charged: 0.00001 XLM
- Valid before: 2026-12-31 16:47:24 UTC
- Amount/destination/operation not supplied.
- Hash: [`f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c`](https://stellar.expert/explorer/testnet/tx/f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c)
- Detailed evidence: [STELLAR-TESTNET-TRANSACTION-F3AECB26.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-F3AECB26.md)
