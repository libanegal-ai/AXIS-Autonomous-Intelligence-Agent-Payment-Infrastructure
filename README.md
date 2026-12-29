# AION X
### Governed AI Agent Payments & Financial Infrastructure

> Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

<p align="center"><strong>Developed by Axis Ledger Lab Ltd</strong></p>

---

## Product quickstart

AI agent payments on Stellar Testnet, designed around policy checks and human approval.

### Who it is for

Finance and treasury operators at businesses experimenting with AI agents who need to let agents prepare payment requests without giving those agents independent authority to move funds. AION X is designed to address the gap between automated payment initiation and accountable human authorization.

### Intended flow

`Agent → Policy → Human Approval → Wallet Signing → Stellar → Horizon Verification → Reconciliation`

This is the intended governed workflow. The complete end-to-end path must be demonstrated against the deployed application before it is described as fully verified.

### Try it

- **Live demo:** https://aion-x-demo.onrender.com (deployment and current commit must be confirmed before judging).
- **Video:** Not yet published.
- **Tested commit:** Not yet confirmed for the current public deployment. See the integration branch and its CI checks; do not treat a branch SHA as proof of the deployed commit.

### Run locally

The demo's documented local commands are:

```bash
cd apps/demo
npm install
npm run dev
```

Open the local URL printed by Vite. These commands are documented in the repository; a clean-machine reproduction has not yet been independently recorded, so they are not labelled as clean-machine tested.

### Verification status

| Part | Status | Evidence |
|---|---|---|
| Policy check | Not yet verified end-to-end | [Policy and governed-payment acceptance plan](docs/AION-X-WORKING-PRODUCT-28-POINT-ACCEPTANCE.md) |
| Human approval | Not yet verified end-to-end | [Policy and governed-payment acceptance plan](docs/AION-X-WORKING-PRODUCT-28-POINT-ACCEPTANCE.md) |
| Wallet signing | Not yet verified end-to-end | [Full Orbit judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) |
| Horizon verification | Not yet verified end-to-end | [Testnet evidence index](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md) |
| Reconciliation | Not yet verified end-to-end | [Policy and governed-payment acceptance plan](docs/AION-X-WORKING-PRODUCT-28-POINT-ACCEPTANCE.md) |

### Testnet evidence

See [docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md).

These transfers are evidence of Testnet transactions only. They do not establish that the AION X application or an AI agent initiated those transfers, or that the complete governed workflow works end-to-end.

### Limitations

- Stellar Testnet only; native XLM demonstration.
- No independent security review has been completed.
- A successful Testnet transfer is not proof of production readiness, autonomous agent execution, or full application workflow verification.
- The agent credential is intended to create payment intents only; human approval and wallet-owner signing remain separate authorization boundaries.

---

## Project summary for judges

See the concise [AION X project summary](docs/AION-X-PROJECT-SUMMARY.md) for the problem, target users, governed payment workflow, current evidence, unfinished release gates, demo status and security scope.

## Full Orbit judge quick links

- **Public source repository:** this GitHub repository.
- **Live Render demo:** https://aion-x-demo.onrender.com
- **Render API health endpoint:** https://aion-x-api-knbr.onrender.com/v1/health
- **Judge walkthrough:** [AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)
- **Consolidated Testnet evidence:** [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md)

The project owner reports **12 successful Stellar Testnet payments**. The evidence pack currently contains **10 complete transaction hashes** and **2 partial hash records**. Each record is labelled according to its evidence status; do not claim all 12 are independently verified.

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

**Current evidence count:** 12 successful payments are owner-reported; 10 complete transaction hashes are recorded in the evidence pack, while 2 records still have partial hashes. Amounts and metadata are not available for every payment. The consolidated table and verification caveats are maintained in [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md).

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
| Transaction 4 | 10 XLM | Successful (owner-reported) | 6475275 | 2026-12-27 19:33:55 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| Transaction 5 | Not recorded | Successful (owner-reported) | 6475293 | 2026-12-27 19:35:25 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| Transaction 6 | 10 XLM | Successful (owner-reported) | 6447384 | 2026-12-26 04:49:40 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |

**Evidence caveat:** These records preserve the exact hashes and metadata recovered from earlier project records. The fifth transaction's amount is not available in the recovered record. The explorer links are provided for independent inspection; this documentation update does not claim a fresh Horizon API verification.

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
