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

## Verified Stellar Testnet payment evidence

A successful **10 XLM native payment** was submitted on Stellar Testnet using a human-controlled wallet and independently verified through Stellar Horizon.

| Evidence | Value |
|---|---|
| Network | Stellar Testnet |
| Asset and amount | 10.0000000 native XLM |
| Result | Successful |
| Ledger | 6470858 |
| Timestamp | 2026-12-27 13:25:50 UTC |
| Transaction hash | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` |

[Verify transaction on Stellar Horizon](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be).

**Evidence boundary:** This confirms a human-wallet-signed Testnet transfer. It does not prove that an AI agent independently signed, broadcast or controlled the payment. The current demo requires a human wallet signature; agent-originated autonomous execution is not claimed.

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

## How to run (Stellar Testnet demo)

### Prerequisites
- Node.js 20+ and npm.
- A disposable PostgreSQL database for the API. Never point a hackathon demo or test suite at a production database.
- A Stellar Testnet wallet (Varial browser extension for desktop; WalletConnect-compatible Varial Mobile for the mobile branch).
- For WalletConnect mobile, set the public WalletConnect Project ID as `VITE_WALLETCONNECT_PROJECT_ID`. Configure allowed origins in the WalletConnect dashboard. This identifier is public configuration, not a wallet secret.

### 1. Configure and migrate the API
```bash
cd apps/api
npm install
cp .env.example .env
# Edit .env: set DATABASE_URL to your disposable PostgreSQL database.
# Generate a fresh 32-byte MFA key locally; never commit it:
openssl rand -base64 32
# Put the generated value in MFA_ENCRYPTION_KEY in .env.
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start:dev
```

The API listens on `http://localhost:3000` by default. Keep the API terminal running.

### 2. Run the browser demo
Open a second terminal:
```bash
cd apps/demo
npm install
# Optional for WalletConnect mobile:
export VITE_WALLETCONNECT_PROJECT_ID="YOUR_PUBLIC_PROJECT_ID"
npm run dev
```
Open the local URL printed by Vite. The demo defaults to the API at `http://localhost:3000/v1` and Stellar Testnet Horizon. Connect a Testnet wallet, authenticate against an appropriately provisioned API account if using the optional API panel, then review and sign a small native-XLM Testnet transaction in the wallet.

### 3. Run automated checks
```bash
cd apps/api
npm run prisma:validate
npm run build
npm run test:identity
```
For the real HTTP-to-PostgreSQL wallet-link suite, use a separate disposable PostgreSQL database with all migrations applied and run:
```bash
DATABASE_URL="postgresql://..." npm run test:wallet-links:integration
```
Do not use a production database for tests. The integration suite intentionally creates and drops a test trigger in the database to verify transaction rollback.

### Demo scope and limitations
- The browser payment demo is native XLM on Stellar Testnet only; it enforces a small demo cap and requires a human wallet signature.
- Browser-local demo policy checks are not a production server-side authorization engine. Wallet linking proves address control; it does not grant an agent authority to spend.
- The current demo does not establish autonomous agent-originated payment execution. Do not describe a manually wallet-signed transfer as an AI-agent payment.
- No production custody, mainnet payment, security certification or independent security audit is claimed.
- Never enter a seed phrase, private key or recovery code into this application or repository.

## Repository documentation

- [Technical Engineering Blueprint v2.0](docs/AION-X-TECHNICAL-ENGINEERING-BLUEPRINT.md)
- [Stellar Hacks: Full Orbit submission readiness checklist](docs/hackathon/FULL-ORBIT-SUBMISSION-CHECKLIST.md)

## Project status and evidence discipline

**Status: Proposed engineering specification / architecture and implementation planning.**

This repository's architecture describes intended design. A capability must not be described as implemented, tested, secure, compliant or production-ready until the corresponding code, tests, operational evidence and independent reviews exist. No certification, regulatory approval, custody authorisation or security audit is claimed by this documentation.

## Organisation

**Axis Ledger Lab Ltd**  
**Project:** AION X  
**Category:** AI Agents · Financial Infrastructure · Blockchain Payments

---

<p align="center"><strong>AION X</strong><br/>Intelligence That Pays.<br/>Infrastructure That Trusts.<br/>Payments That Scale.</p>
