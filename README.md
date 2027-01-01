# AION X

<p align="center">
  <strong>GOVERNED AI AGENT PAYMENTS & FINANCIAL INFRASTRUCTURE</strong><br/>
  <em>Intelligence That Acts. Payments That Verify. Infrastructure That Scales.</em>
</p>

<p align="center">
  <a href="https://aion-x-demo.onrender.com/">Live Demo</a> ·
  <a href="https://aion-x-api-knbr.onrender.com/v1/health">API Health</a> ·
  <a href="https://dorahacks.io/build/56947">DoraHacks</a> ·
  <a href="AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md">Judge Runbook</a> ·
  <a href="AION-X-TESTNET-EVIDENCE.md">Testnet Evidence</a>
</p>

<p align="center">
  <strong>Built by Axis Ledger Lab Ltd</strong>
</p>

---

## Overview

**AION X is an AI-agent payment infrastructure project designed to let software agents prepare financial actions while keeping authorization, signing, and verification under explicit human and system control.**

It addresses a central challenge in autonomous finance: how can an AI agent initiate a payment without receiving unrestricted authority over funds?

AION X separates the payment lifecycle into enforceable trust boundaries:

> **AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

The current implementation focuses on a governed payment workflow on **Stellar Testnet**, with native XLM used for the demonstrated network transactions. Mainnet payments, production custody, and unrestricted autonomous signing are not claimed.

## Product at a glance

| | |
|---|---|
| **Project** | AION X |
| **Category** | AI agents · Payment infrastructure · Financial technology |
| **Builder** | Axis Ledger Lab Ltd |
| **Primary network** | Stellar |
| **Current environment** | Stellar Testnet |
| **Demonstration asset** | Native XLM |
| **Backend** | NestJS · Prisma · PostgreSQL |
| **Frontend** | Web demo · Stellar wallet integration |
| **Hosting direction** | Render |
| **Product thesis** | Governed AI agent payments with real limits |

## Live project links

- **Demo:** [https://aion-x-demo.onrender.com/](https://aion-x-demo.onrender.com/)
- **API health:** [https://aion-x-api-knbr.onrender.com/v1/health](https://aion-x-api-knbr.onrender.com/v1/health)
- **Source code:** [GitHub repository](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure)
- **Hackathon submission:** [DoraHacks — AION X](https://dorahacks.io/build/56947)

*Hosting URLs are provided as project endpoints; their current availability should be checked directly. A documentation update does not itself change Render service configuration.*

---

## The problem

AI agents can increasingly plan and initiate complex workflows, but financial execution introduces risks that ordinary agent permissions do not solve:

- An agent may attempt to exceed an organisation's spending authority.
- A compromised credential may be used to create unauthorised requests.
- A requester may attempt to approve their own payment.
- A submitted transaction may be mistaken for a confirmed settlement.
- Internal records may diverge from authoritative blockchain evidence.
- Giving an AI process direct access to wallet keys creates an unacceptable trust concentration.

AION X is designed around separation of duties, deterministic policy enforcement, human authorization, wallet-owner signing, and independent settlement verification.

## How AION X works

```text
AI Agent
   |
   v
Payment Intent
   |
   v
Identity & Permission Checks
   |
   v
Financial Policy Engine
   |
   v
Distinct Human Approval
   |
   v
Wallet-Owner Authorization & Signing
   |
   v
Stellar Network
   |
   v
Horizon Verification
   |
   v
Reconciliation & Audit Evidence
```

The agent can request an action; it cannot grant itself authority to execute that action. Approval, wallet signing, network submission, and independent verification remain distinct steps.

## Five product pillars

### 1. AION Agent Wallet
Agent identity, scoped credentials, wallet connectivity, spending permissions, and human-controlled authorization.

### 2. AION Payment Infrastructure
Payment intents, transaction orchestration, network submission boundaries, and settlement lifecycle management.

### 3. AION Payments Intelligence
Payment visibility, transaction records, reconciliation, analytics, and evidence-oriented reporting.

### 4. AION Treasury & Cross-chain
Treasury workflows and future multi-network capabilities. Cross-chain execution and expanded asset support remain roadmap items until implemented and validated.

### 5. AION Trust & Security
Identity controls, deterministic policies, separation of duties, audit integrity, credential revocation, and security governance.

---

## Security and authorization model

AION X follows a least-privilege model.

**Agent credentials may:**
- Authenticate an authorised agent.
- Create payment intents within the credential's permitted scope.
- Submit requests for policy evaluation.

**Agent credentials may not:**
- Approve their own payment requests.
- Link or take ownership of a wallet.
- Sign or broadcast transactions.
- Reserve transaction hashes.
- Reconcile transactions as settled.
- Read or access wallet private keys.

Human OWNER/ADMIN roles manage agent activation and credential issuance. Approval must be distinct from the requester where policy requires it. The wallet owner remains responsible for the signing authorization.

### Implemented security controls

The repository includes implementation and automated test coverage for areas including:

- Identity, role-based access control, MFA-related flows, and rate limiting.
- Scoped, expiring agent credentials and credential revocation.
- Financial policy checks, spending limits, allowlists, and emergency freeze controls.
- Separation of requester and approver.
- Idempotency and transaction-state handling.
- Append-only audit-chain mechanisms.
- Stellar transaction/XDR validation and Horizon-based reconciliation checks.
- API origin controls and production configuration safeguards.

These controls are not a substitute for a complete independent security audit or production certification. See the [threat model](docs/security/AION-X-THREAT-MODEL.md) and [technical hardening notes](docs/AION-X-TECHNICAL-HARDENING.md).

---

## Testnet activity and evidence

### Payment count

The project owner reports **23 successful Stellar Testnet payments**:

| Evidence group | Count | Evidence description |
|---|---:|---|
| Earlier payment set | 12 | Previously documented with complete transaction hashes and independently checked against Stellar Horizon Testnet |
| Additional payments supplied on 31 December 2026 | 11 | Owner-supplied transaction evidence; individual records must be consolidated and independently rechecked before all 11 are labelled Horizon-verified |
| **Total reported** | **23** | **12 + 11 = 23** |

**Important evidence distinction:** the 23-payment total is the project owner's reported total. The earlier 12-payment set was documented as Horizon-verified at the time recorded in the evidence index. The additional 11 are not automatically described as independently verified merely because transaction details were supplied. See the [consolidated Testnet evidence file](AION-X-TESTNET-EVIDENCE.md) and [judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) for the evidence boundary and latest record status.

### Example: independently documented 10 XLM payment

| Field | Value |
|---|---|
| Network | Stellar Testnet |
| Asset | Native XLM |
| Amount | 10 XLM |
| Status | Successful |
| Ledger | 6470858 |
| Timestamp | 27 December 2026, 13:25:50 UTC |
| Transaction hash | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` |

[Verify transaction on Stellar Horizon](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be).

**What this proves:** successful Testnet settlement for the recorded transaction. It does not, by itself, prove that an AI agent originated and completed the entire governed payment lifecycle.

---

## Technology

| Layer | Current project technology / direction |
|---|---|
| API | NestJS · Node.js · TypeScript |
| Data access | Prisma |
| Database | PostgreSQL |
| Blockchain | Stellar |
| Wallet integration | `@stellar/varial-sdk` |
| Stellar SDK | `@stellar/stellar-sdk` |
| Demo | Web application in `apps/demo` |
| Hosting | Render |
| Automated checks | GitHub Actions |

The repository is structured around modular boundaries. The architecture does not assume that every logical capability must become a separate microservice.

## Run locally

### Requirements

- Node.js and npm compatible with the repository lockfiles.
- PostgreSQL for API integration and persistence workflows.
- A Stellar Testnet wallet for wallet-interaction testing.

### Start the demo

```bash
cd apps/demo
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Validate the API

From the repository root, install the API dependencies and configure a disposable PostgreSQL database:

```bash
cd apps/api
npm ci
```

Then run the repository's Prisma validation, type checking, build, and test scripts:

```bash
DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma validate
DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma generate
npm run typecheck
npm run build
npm run test:identity
npm run test:agent-credentials
npm run test:policy
npm run test:wallet
npm run test:stellar
npm run test:signing
npm run test:xdr
npm run test:custody
```

Use a disposable test database. Never point local test commands at a production database.

### API environment

Configure secrets through the deployment environment or a local untracked environment file. Never commit credentials.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `MFA_ENCRYPTION_KEY` | 32-byte base64 key for protected MFA secret storage |
| `CORS_ORIGINS` | Explicitly allowed browser origins |
| `WALLET_LINK_DOMAIN` | Canonical frontend hostname used for wallet-link challenges |
| `AION_X_BOOTSTRAP_SECRET` | Optional one-time first-OWNER bootstrap secret; remove after use |
| `PORT` | API listening port; defaults to `3000` |

Production wallet-link configuration must use the canonical HTTPS frontend origin and must fail closed when required configuration is absent. See [API local quickstart](docs/API-LOCAL-QUICKSTART.md), [first-owner bootstrap](docs/FIRST-OWNER-BOOTSTRAP.md), and [Render deployment guide](docs/RENDER-HOSTING-DEPLOYMENT.md).

---

## Current scope and roadmap

### Current scope

- Stellar Testnet.
- Native XLM payment demonstrations.
- Human-controlled wallet signing.
- Agent credential and payment-intent API boundaries.
- Financial policy and approval separation components.
- Audit and reconciliation-oriented implementation.

### Roadmap — not represented as completed

- USDC support, subject to network, issuer, technical, and legal validation.
- Soroban-based components where justified.
- Cross-chain treasury and additional network adapters.
- Advanced payment intelligence and risk analytics.
- x402 / machine-payment protocol integrations.
- Mainnet operations, subject to security, operational, and legal release gates.

No Mainnet custody, production financial service, regulatory approval, or independent security certification is claimed.

## Release readiness and open gates

The project is under active development. Passing automated tests and recording successful Testnet transfers are meaningful evidence, but they are not equivalent to production readiness.

The following remain release-evidence gates:

- A witnessed end-to-end agent-to-Horizon execution showing intent, policy decision, distinct human approval, wallet-owner signing, successful network settlement, and API reconciliation in one traceable session.
- A clean-clone judge walkthrough.
- Independent security review and remediation of findings.
- Backup/restore and operational incident-response evidence.
- Live device compatibility and return-to-app validation.
- Customer discovery and a validated pilot.

The project owner has reported repeated iPhone wallet-connection testing. That report is retained as owner-reported context; it is not presented as an independent device-compatibility certification.

See [AION X final release status](AION-X-FINAL-RELEASE-STATUS.md) and the [working-product judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md).

---

## Documentation index

| Document | Purpose |
|---|---|
| [Project summary](docs/AION-X-PROJECT-SUMMARY.md) | Product, market problem, architecture, and status |
| [Canonical product strategy](docs/AION-X-CANONICAL-PRODUCT-STRATEGY.md) | Official positioning and five pillars |
| [Testnet evidence](AION-X-TESTNET-EVIDENCE.md) | Transaction evidence and verification notes |
| [Judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) | Demo and judging walkthrough |
| [Agent credential runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) | Agent credential permissions and request lifecycle |
| [SEP-53 wallet linking](docs/WALLET-LINK-SEP53.md) | Wallet ownership-linking flow |
| [Threat model](docs/security/AION-X-THREAT-MODEL.md) | Security threats and controls |
| [Technical hardening](docs/AION-X-TECHNICAL-HARDENING.md) | API and wallet-owner trust boundaries |
| [Render deployment](docs/RENDER-HOSTING-DEPLOYMENT.md) | Hosting configuration and deployment evidence |
| [DoraHacks submission copy](docs/DORAHACKS-SUBMISSION-COPY.md) | Hackathon-aligned project description |

## Project identity

**Axis Ledger Lab Ltd**  
**Project:** AION X  
**Positioning:** AI Agent Wallet & Payment Infrastructure  
**Tagline:** Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

---

<p align="center">
  <strong>AION X</strong><br/>
  AI may initiate.<br/>
  Policies must authorize.<br/>
  Secure infrastructure must execute.<br/>
  Independent evidence must verify.
</p>
