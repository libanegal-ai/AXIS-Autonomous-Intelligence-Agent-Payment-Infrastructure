# AION X
### Governed AI Agent Payments & Financial Infrastructure

**AI Agent Wallet & Payment Infrastructure**

> Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

<p align="center"><strong>Developed by Axis Ledger Lab Ltd</strong></p>

---

## Overview

AION X is an **AI Agent Wallet & Payment Infrastructure** prototype focused on governed agent-originated payments. It lets an organisation give an AI agent a narrowly scoped credential to request a Stellar payment without giving that agent authority to approve, sign, broadcast or control wallet keys.

**Core principle:** AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

The current implementation candidate is a Stellar Testnet workflow using native XLM. The browser demo and API code include agent identity and credentials, payment-intent creation, server-side policy checks, distinct human approval, wallet-owner signing, pre-broadcast transaction-hash reservation and independent Stellar Horizon reconciliation. A fresh, witnessed judge-run payment through every step is still required before claiming the complete flow has been independently demonstrated.

## Five product pillars

1. **AION Agent Wallet** — organisation-scoped agent identity, short-lived least-privilege credentials, wallet linking and human-controlled signing. The agent does not hold wallet keys.
2. **AION Payment Infrastructure** — payment intents, policy evaluation, approval workflow, transaction-hash reservation and Stellar Testnet settlement verification.
3. **AION Payments Intelligence** — payment activity and audit visibility. Advanced analytics, forecasting and full transaction indexing remain roadmap work.
4. **AION Treasury & Cross-chain** — early ledger, account and balance foundations. Cross-chain execution and production stablecoin support are not implemented.
5. **AION Trust & Security** — authentication and MFA components, organisation/agent binding, credential expiry/revocation, rate limiting, audit records and approval separation. These controls are not an independent security audit or production certification.

## Implementation status

| Product area | Current candidate status | What is actually present |
|---|---|---|
| AION Wallet | Partial | Desktop/mobile wallet adapter code and SEP-53 wallet identity linking; the project owner reports 10 successful iPhone wallet connections, while desktop compatibility and independently reviewable device evidence remain open |
| AION Pay | Core Testnet workflow implemented in code | Payment intents, server-side policy, distinct approval, wallet-owner signing, hash reservation and Horizon reconciliation |
| AION Agents | Implemented API/UI path | Organisation-scoped lifecycle, PAUSED-by-default agents, permission grant, short-lived credentials, issue/list/revoke and agent-originated intents |
| AION Connect | Partial | Versioned authenticated API and endpoint foundations; no complete SDK or self-service developer portal |
| AION Sentinel | Partial | Credential restrictions, payment limits, approval separation and audit controls; no full risk-operations product |
| AION Treasury | Partial | Ledger/account/balance foundations; no fully evidenced production double-entry posting and reversal workflow |
| AION Commerce | Partial | Merchant/invoice foundations; no complete checkout and settlement product |
| AION Intelligence | Partial | Read-only payment overview; no forecasting or autonomous financial decision product |

“Implemented” refers to code and automated test coverage in the candidate branch. It does not mean production-ready, independently audited, or proven in a live judge walkthrough. See the [Full Orbit judge guide](docs/FULL-ORBIT-JUDGE-GUIDE.md) and [demo runbook](apps/demo/README.md).

## Network and asset scope

- **Network:** Stellar Testnet only.
- **Asset:** native XLM only in the demonstrated payment flow.
- **Wallet authority:** the human wallet owner explicitly signs; AION X does not receive the wallet's secret key.
- **USDC, other stablecoins, Mainnet and cross-chain settlement:** future work, not current demonstrated support.
- **Soroban:** experimental contract work is separate from the currently demonstrated API/browser payment path; no production contract deployment or independent audit is claimed.
- **Hosting direction:** Render. A hosted URL must be checked against the exact candidate commit before being described as the current judge build.

## Current candidate and automated validation

The current Full Orbit implementation candidate is branch `feat/aion-x-module-dashboard-shell`, commit `a586f41a72e10051410381e9f79f8a8bd5dc553d`. Its implementation PR [#48](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48) remains a Draft and is not merged into `main`.

All three GitHub Actions workflows completed successfully for that exact candidate commit:

- [API identity checks — run 52219505741](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505741): PASS.
- [Browser demo build — run 52219505642](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505642): PASS.
- [AION X validation — run 52219505623](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505623): PASS, including isolated PostgreSQL migration/schema checks, API build/typecheck, payment and wallet-link integration tests, module test suites and temporary staging runtime health/migration checks.

These CI results prove the listed automated checks on that exact commit. They do not prove a clean-clone judge walkthrough, desktop compatibility, independently witnessed device validation, customer validation, independent security review or production readiness. The project owner reports 10 successful iPhone wallet connections.

## Verified Stellar Testnet payment demonstrations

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

**Scope clarification:** These records demonstrate successful payments signed through a human-controlled wallet and verified on Stellar Testnet. They do not demonstrate autonomous AI-agent signing, unrestricted agent control of funds, or production payment readiness. They do not constitute a security audit, certification or regulatory approval.

## How to run the integrated Stellar Testnet demo

### Prerequisites
- Node.js 22 or later and npm.
- A dedicated disposable PostgreSQL database for AION X.
- An existing AION X user account with organisation membership.
- Two distinct authorised organisation members if the policy requires two approvals.
- Varial wallet (formerly Freighter) configured for Stellar Testnet and funded with test XLM.

### Start the API
Copy `apps/api/.env.example` to `apps/api/.env`. Configure `DATABASE_URL` for a dedicated AION X database, generate a secure `MFA_ENCRYPTION_KEY` with `openssl rand -base64 32`, set `CORS_ALLOWED_ORIGINS` to the exact browser origin, and set `WALLET_LINK_DOMAIN` to the local host.

```bash
cd apps/api
npm ci
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run build
npm run typecheck
npm run test:identity
npm run test:payments
npm run test:wallet-links:integration
npm run start:dev
```

The API listens on `http://localhost:3000/v1` by default. Never point local tests or a hackathon demo at a production database or any database used by another project.

### Start the browser demo
In a second terminal:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the local Vite URL. Authenticate with an existing AION X account, select an organisation, configure its XLM Testnet policy as OWNER/ADMIN, connect and SEP-53-link a Varial wallet, create a payment intent, and obtain the required approvals from distinct authorised members. The linked wallet owner then reviews and signs; the API records the transaction hash before broadcast and independently reconciles the payment against Stellar Horizon.

For a remote API, set `VITE_API_BASE_URL` to an HTTPS API URL ending in `/v1`. After authentication, an OWNER/ADMIN can create a PAUSED agent, activate it, issue a one-time short-lived credential, and submit an agent-originated payment intent from the Agent Management panel. The request is attributed to the sponsoring user and agent, then enters the same human approval queue. A separate authorized human must approve; the wallet owner explicitly signs and submits; AION X independently reconciles against Stellar Testnet Horizon.

### Automated checks
```bash
cd apps/demo
npm ci
npm run build
```

The API's PostgreSQL integration checks are run from `apps/api` using the dedicated disposable test database configured for CI. See the [Full Orbit judge guide](docs/FULL-ORBIT-JUDGE-GUIDE.md), [working product runbook](docs/AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md), [98-point judge execution plan](docs/AION-X-98-POINT-EXECUTION-PLAN.md), and [demo runbook](apps/demo/README.md) for the full walkthrough.

### Current integration boundary
The browser demo exposes the organization-scoped agent lifecycle and credential workflow as well as the backend payment-governance lifecycle: organisation policy, agent creation and status, credential issue/list/revoke, agent-originated payment intents, distinct human approvals, verified wallet linking, pre-broadcast transaction-hash reservation, and server-side Horizon reconciliation. The human-controlled wallet remains the signing boundary; AION X never receives the user's secret key. Agent credentials cannot approve, sign, broadcast or reconcile payments. No production custody, Mainnet readiness, security certification, or independent security audit is claimed.

## DoraHacks: Stellar Hacks — Full Orbit

The judge-facing project description is maintained in [DoraHacks submission copy](docs/DORAHACKS-SUBMISSION-COPY.md). It is written to match the implementation status and evidence in this repository; update the DoraHacks project page manually from that copy and verify the public page after saving.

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

## Development roadmap

1. **Financial core:** organisations, authentication, agent identity, wallet abstraction, database and double-entry ledger.
2. **Secure payments:** Stellar Testnet adapter, payment lifecycle, idempotency, signing boundary and independent verification.
3. **Governance:** spending policies, approvals, emergency controls and audit evidence.
4. **AI intelligence:** agent orchestration, risk checks, simulation and constrained tool execution.
5. **Developer ecosystem:** API, SDK, webhooks, sandbox and integration documentation.
6. **Enterprise expansion:** merchant workflows, treasury features and carefully validated additional networks.

## Repository documentation

- [Technical Engineering Blueprint v2.0](docs/AION-X-TECHNICAL-ENGINEERING-BLUEPRINT.md)
- [Stellar Testnet 1 XLM transaction evidence](docs/evidence/STELLAR-TESTNET-TRANSACTION-95770F22.md)
- [Consolidated Stellar Testnet payment evidence — six transactions, 32 XLM known subtotal](docs/AION-X-TESTNET-EVIDENCE.md)
- [Working Product judge runbook](docs/AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)
- [Full Orbit judge guide](docs/FULL-ORBIT-JUDGE-GUIDE.md)
- [Market Fit and Pilot Validation Plan](docs/MARKET-FIT-AND-PILOT-PLAN.md)\n- [Agent Identity and Credentials API](docs/AGENT-IDENTITY-CREDENTIALS.md)\n- [Full Orbit Judging Readiness and Evidence Plan](docs/AION-X-FULL-ORBIT-JUDGING-READINESS.md)\n- [External Validation and Release Pack](docs/AION-X-EXTERNAL-VALIDATION-AND-RELEASE-PACK.md)

## Project status and evidence discipline

**Status: active Stellar Testnet implementation candidate on an unmerged PR stack.** The candidate contains a working human-governed payment path and an agent-credential/API request path with automated PostgreSQL integration coverage. The agent can create payment intents only. A separate authorised human approves; the wallet owner signs; the API reserves the exact transaction hash before broadcast and independently reconciles the matching transaction/payment operation against Stellar Horizon.

The project owner reports **10 successful Stellar Testnet transactions**, and the evidence tracker now lists the exact ten hashes as **10/10**. The ten records are based on owner-supplied and repository explorer summaries; not all ten have been freshly rechecked against Horizon in this document. A separate successful transaction is retained as supplemental evidence outside the ten-count. These transfers demonstrate Testnet activity only and are not proof that AION X originated them through its governed agent workflow. Keep transaction evidence separate from the witnessed agent → policy → distinct approval → wallet signing → Horizon verification proof.

**Remaining evidence gates:** a clean-clone walkthrough by someone other than the implementer; one witnessed agent-originated Testnet payment tied to the same agent, intent, policy, separate approval, wallet signature, reserved hash and Horizon receipt; desktop wallet compatibility and independently reviewable device evidence (the owner reports 10 successful iPhone wallet connections); customer discovery/usability evidence; and independent security review with remediation and retest.

Do not claim Mainnet, real-money custody, autonomous signing, production readiness, independent security approval, certification, regulatory approval or product-market fit. A passing CI run is not a substitute for the outstanding live and external evidence.

## Organisation

**Axis Ledger Lab Ltd**  
**Project:** AION X  
**Category:** AI Agents · Financial Infrastructure · Blockchain Payments

---

<p align="center"><strong>AION X</strong><br/>Intelligence That Pays.<br/>Infrastructure That Trusts.<br/>Payments That Scale.</p>
