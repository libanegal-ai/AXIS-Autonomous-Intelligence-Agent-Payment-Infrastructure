# AION X
### AI Agent Wallet & Payment Infrastructure

**Autonomous Financial Operating Infrastructure**

> Intelligence That Pays. Infrastructure That Trusts. Payments That Scale.

<p align="center"><strong>Developed by Axis Ledger Lab Ltd</strong></p>

---

## Overview

AION X is a proposed financial infrastructure platform for AI agents, programmable wallets and policy-governed digital payments. It is designed to let developers and organisations create agents that can request, coordinate and execute financial actions within explicit permissions, spending controls and verifiable transaction workflows.

AION X is not intended to give AI models unrestricted control of funds or private keys. The core principle is:

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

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
- **Initial asset direction:** USDC, subject to supported network issuance, issuer requirements and technical/legal validation.
- **Smart contracts:** Soroban where a contract is required and justified.
- **Future network research:** Ethereum and Solana; no production support is implied.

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

The API listens on `http://localhost:3000/v1` by default. Never point local tests or a hackathon demo at a production database or the AXIS Battery database.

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

## Stellar Hacks: Full Orbit submission\n\n- [Final judge submission pack](docs/FULL-ORBIT-FINAL-SUBMISSION-PACK.md) — project pitch, exact candidate CI evidence, eight-module implementation status, market-fit boundaries, five-minute judge walkthrough and final checklist.\n- [Full Orbit judge guide](docs/FULL-ORBIT-JUDGE-GUIDE.md)\n- [Working product judge runbook](docs/AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)\n\n## Transaction lifecycle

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

**Status: Active implementation candidate on the unmerged Full Orbit PR stack.** The repository contains a working human-governed Stellar Testnet payment path and a scoped agent-credential/API request path with automated PostgreSQL integration coverage. The browser demo includes an agent-originated payment-intent path with least-privilege credentials; live device compatibility, clean-clone judge walkthrough, customer validation and independent security review remain release/evidence gates.

This repository's architecture describes intended design. A capability must not be described as implemented, tested, secure, compliant or production-ready until the corresponding code, tests, operational evidence and independent reviews exist. No certification, regulatory approval, custody authorisation or security audit is claimed by this documentation.

## Organisation

**Axis Ledger Lab Ltd**  
**Project:** AION X  
**Category:** AI Agents · Financial Infrastructure · Blockchain Payments

---

<p align="center"><strong>AION X</strong><br/>Intelligence That Pays.<br/>Infrastructure That Trusts.<br/>Payments That Scale.</p>
