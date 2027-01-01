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

<p align="center"><strong>Built by Axis Ledger Lab Ltd</strong></p>

---

## What is AION X?

**AION X is governed payment infrastructure for AI agents.** It lets an authorised software agent request a payment while keeping financial policy, human approval, wallet-owner signing, execution and settlement verification in separate control boundaries.

The problem is not simply how an AI agent can send money. It is how an organisation can delegate bounded payment work without giving the agent unrestricted authority over funds.

> **AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

The current demonstrated network scope is **Stellar Testnet with native XLM**. This repository does not claim live Mainnet payments, production custody, autonomous key control or regulatory approval.

## Explore the project

| Resource | Link |
|---|---|
| Live demo | [aion-x-demo.onrender.com](https://aion-x-demo.onrender.com/) |
| API health | [aion-x-api-knbr.onrender.com/v1/health](https://aion-x-api-knbr.onrender.com/v1/health) |
| Source code | [GitHub repository](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure) |
| Hackathon submission | [DoraHacks — AION X](https://dorahacks.io/build/56947) |
| Testnet transaction register | [23-payment evidence register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md) |
| Judge walkthrough | [Working-product runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) |

*The links are project endpoints, not a live uptime guarantee. Check the endpoints directly before a judging session. Render service configuration and deployment state must be verified in Render; changing this README does not change a deployment.*

## Why it matters

Autonomous software can create financial risk when its permissions are broader than the task it was asked to perform. AION X is designed to address six practical failure modes:

- **Excessive authority:** an agent must not be able to move funds merely because it can create a request.
- **Credential compromise:** an agent secret should not grant approval or signing powers.
- **Self-approval:** the requester or credential issuer must not approve its own request where separation of duties applies.
- **Transaction substitution:** a signed transaction must match the authorised payment details.
- **False settlement claims:** a submitted transaction is not the same as a verified ledger result.
- **Audit gaps:** an organisation needs traceable decisions and evidence across the payment lifecycle.

## Governed payment architecture

```mermaid
flowchart TD
    A[AI agent] -->|Scoped credential| B[Payment intent API]
    B --> C[Identity and permission checks]
    C --> D[Financial policy engine]
    D -->|Within policy| E[Distinct human approval]
    D -->|Needs approval / denied| X[Hold or reject]
    E --> F[Wallet-owner review and signing]
    F --> G[Signed transaction verification]
    G --> H[Stellar Testnet]
    H --> I[Horizon read-back]
    I --> J[Reconciliation and audit evidence]
```

Each stage has a distinct responsibility. A successful check at one stage does not bypass the next.

### Authority boundaries

| Actor / component | May do | Must not do |
|---|---|---|
| Agent credential | Create payment intents within its scope | Approve, sign, broadcast, reconcile or access wallet keys |
| Policy engine | Evaluate limits, allowlists, freezes and approval requirements | Sign or move funds |
| Distinct human approver | Approve or reject an eligible request | Approve a request they are prohibited from approving |
| Wallet owner | Review and sign the exact transaction in their wallet | Delegate private-key custody to the agent |
| Execution boundary | Validate and submit an already wallet-signed envelope | Create a wallet-owner signature |
| Stellar Horizon | Provide independent network transaction data | Rely on an agent's unverified assertion |

## Core product capabilities

### 1. AION Agent Wallet
Agent identity, organisation binding, scoped credentials, credential expiry and revocation, and wallet-aware authorization.

### 2. AION Payment Infrastructure
Payment intents, idempotency, policy-gated authorization, transaction validation, execution-state controls and settlement lifecycle handling.

### 3. AION Payments Intelligence
Payment visibility, reconciliation, audit history and evidence-oriented reporting.

### 4. AION Treasury & Cross-chain
A product direction for treasury workflows and additional network adapters. Cross-chain execution is roadmap work, not a current live capability.

### 5. AION Trust & Security
Least privilege, separation of duties, financial limits, credential controls, audit integrity and fail-closed security boundaries.

## Agent runtime API example

The machine-agent runtime endpoint documented in this repository is:

`POST /v1/agent/payment-intents`

Example request (replace the placeholders with valid Testnet values):

```bash
curl --request POST \
  --url "https://aion-x-api-knbr.onrender.com/v1/agent/payment-intents" \
  --header "Authorization: Bearer aionx_ag_<YOUR_AGENT_CREDENTIAL>" \
  --header "Content-Type: application/json" \
  --data '{
    "idempotencyKey": "agent-run-2027-0001",
    "amount": "1.25",
    "assetCode": "XLM",
    "network": "stellar-testnet",
    "recipient": "<STELLAR_TESTNET_G_ADDRESS>",
    "sourceAddress": "<CONNECTED_WALLET_G_ADDRESS>"
  }'
```

The server derives the organisation and agent identity from the credential; the caller does not select another agent identity in the request body. The runtime credential supports the `payment_intents:create` scope only. It does not approve or execute the payment.

See [Agent Credential Runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) for credential lifecycle, administrative endpoints, policy behavior and database test coverage. Do not paste real credentials into documentation, chat messages or source control.

## Current implementation and security controls

The repository contains a NestJS API foundation with Prisma/PostgreSQL persistence and a browser-based Stellar Testnet demo. Documented implementation areas include:

- Organisation identity, role checks and MFA-related flows.
- Expiring, revocable machine-agent credentials; raw credentials are returned once and stored as digests.
- Payment-intent creation and idempotency.
- Financial policy checks, spending limits, recipient/network allowlists and emergency freeze controls.
- Distinct-human approval rules.
- Wallet-owner signing and signed Stellar XDR validation.
- Transaction-hash reservation and fail-closed execution/reconciliation controls.
- Append-only, hash-chained audit evidence and PostgreSQL integration tests.
- Horizon-based transaction and payment-operation read-back.

**Important demo boundary:** the browser demo has a local fallback policy path when the backend is not connected. That local path is for demonstration only and is user-modifiable; it is not an authoritative server-side financial policy. When the API path is used, the demo documentation describes backend policy authorization and a separate approval step. The browser demo does not claim that every isolated backend signing-coordinator capability is already integrated into one live, witnessed workflow.

For the detailed implementation boundary, read [Agent Credential Runtime](docs/AGENT-CREDENTIAL-RUNTIME.md), [Technical Hardening](docs/AION-X-TECHNICAL-HARDENING.md), [SEP-53 Wallet Linking](docs/WALLET-LINK-SEP53.md), and [End-to-End Acceptance](AION-X-END-TO-END-WORKFLOW-AND-WORKING-PRODUCT-ACCEPTANCE.md).

## Testnet activity and evidence

The project owner reports **23 successful Stellar Testnet payments**. The evidence is deliberately separated by verification status:

| Evidence group | Count | Published status |
|---|---:|---|
| Earlier payment set | 12 | Complete hashes and Horizon verification documented in the evidence index |
| Additional records supplied on 31 December 2026 | 11 | Owner-reported; records #16–#23 recovered with hashes; #13–#15 still require exact original-record restoration and the additional records require fresh Horizon re-check |
| **Total reported** | **23** | **12 + 11 = 23; not 23 independently re-verified in the current register** |

The original 12-payment set records **3,143 XLM** in native-XLM Testnet transfers. The eight recovered additional transaction summaries do not contain all payment amounts and destinations, so no additional aggregate amount is inferred.

### Example independently documented transfer

| Field | Value |
|---|---|
| Network | Stellar Testnet |
| Asset | Native XLM |
| Amount | 10 XLM |
| Status | Successful in the published Horizon check |
| Ledger | 6470858 |
| Processed | 27 December 2026, 13:25:50 UTC |
| Transaction | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` |

[Open this transaction on Stellar Horizon Testnet](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be).

**Evidence limitation:** these historical transfers prove Testnet payment activity when checked against Horizon. They do not, by themselves, prove that an AION X agent initiated them or that each passed policy evaluation, distinct human approval, wallet-owner signing and application reconciliation. See the [full evidence index](AION-X-TESTNET-EVIDENCE.md) and [23-payment register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md).

## Target users and initial use cases

AION X is initially designed for organisations that want to delegate routine payment preparation to software while retaining control over authorization and funds.

| Initial user / buyer | Example workflow | Control objective |
|---|---|---|
| Finance and treasury teams | Prepare supplier or operational payments | Enforce budgets, allowlists and approval thresholds |
| AI-agent platform operators | Let agents request bounded payments for approved tasks | Prevent agent credentials from becoming signing credentials |
| Payment and fintech infrastructure teams | Add policy and evidence layers around agent-originated payment requests | Keep authorization, signing and settlement verification separable |
| Digital-asset operations teams | Review Testnet payment intents and reconciliation evidence | Match application state to authoritative ledger data |

These are target use cases, not claims of signed customers, revenue, market share or completed pilots. Customer discovery and pilot validation remain open work.

## Technology

| Layer | Technology / scope |
|---|---|
| API | NestJS · Node.js · TypeScript |
| Persistence | Prisma · PostgreSQL |
| Blockchain | Stellar |
| Wallet | Varial wallet integration (formerly Freighter) |
| Stellar libraries | `@stellar/stellar-sdk` · `@stellar/varial-sdk` |
| Demo frontend | Vite-based web application in `apps/demo` |
| Hosting direction | Render |
| CI | GitHub Actions |

The system is modular; the architecture does not assume every capability must become a separate microservice.

## Run locally

### Requirements

- Node.js 20+ for the API quickstart; the demo README specifies Node.js 22+.
- npm.
- PostgreSQL for API persistence and integration workflows.
- A Stellar Testnet wallet for wallet-interaction testing.

### Start the demo

```bash
cd apps/demo
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Stellar Testnet funds only.

### Start the API locally

The API package does not currently include a committed npm lockfile; use the documented local install procedure rather than assuming `npm ci` is available:

```bash
cd apps/api
npm install
cp .env.example .env
```

Set `DATABASE_URL` to a disposable local PostgreSQL database and generate a local `MFA_ENCRYPTION_KEY`. Then:

```bash
npm run prisma:generate
npx prisma db push --schema prisma/schema.prisma
npm run start:dev
```

**Safety:** `prisma db push` is documented only for a fresh, disposable local development database. Never use it against production, staging, shared or data-bearing databases. For the exact setup and limits, see [API Local Quickstart](docs/API-LOCAL-QUICKSTART.md).

### Available API checks

Run from `apps/api` after dependencies and the required test environment are configured:

```bash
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
npm run test:integration
```

A command listed here is not a claim that it was run in this README update. Record actual CI or local output before reporting a check as passing.

## Scope and roadmap

### Current demonstrated scope
- Stellar Testnet.
- Native XLM.
- Explicit wallet-owner signing in the browser demo.
- Agent credential and payment-intent API path.
- Financial policy and distinct-approval components.
- Horizon read-back and reconciliation-oriented backend components.

### Roadmap — not claimed as complete
- USDC support, subject to network, issuer, technical and legal validation.
- Soroban components where justified by product requirements.
- Cross-chain treasury and additional network adapters.
- Advanced payment intelligence and risk analytics.
- x402 / machine-payment protocol integrations.
- Mainnet operations, subject to independent security, legal and operational release gates.

## Release gates and honest status

A successful unit test, a passing CI job, a Render process starting, a wallet connection or a Testnet transfer is useful evidence—but none alone establishes production readiness.

The following evidence gates remain open in the project documentation:

1. One witnessed end-to-end session correlating agent ID, payment intent, policy decision, distinct human approval, wallet-owner signature, Stellar transaction hash, Horizon result and API reconciliation.
2. A clean-clone, clean-browser judge walkthrough that demonstrates the backend-authorized path rather than the local-demo fallback.
3. Independent security review findings attached to the repository, with remediation evidence.
4. Backup/restore, monitoring and incident-response evidence.
5. Current desktop/mobile wallet compatibility and return-to-app validation.
6. Customer discovery and a documented pilot.

The owner has reported repeated iPhone wallet-connection testing. That report is retained as owner-reported context; it is not presented as independent device certification. The project is a Testnet development/demo project, not a production financial service.

## Documentation

| Document | What it covers |
|---|---|
| [Project Summary](docs/AION-X-PROJECT-SUMMARY.md) | Product scope, implementation and release gates |
| [Canonical Product Strategy](docs/AION-X-CANONICAL-PRODUCT-STRATEGY.md) | Positioning and five pillars |
| [Innovation & Differentiation](AION-X-INNOVATION-AND-DIFFERENTIATION.md) | Differentiation thesis and evidence boundary |
| [Agent Credential Runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) | Credential lifecycle and agent API |
| [Financial Policy Authorization](docs/AION-X-FINANCIAL-POLICY-AUTHORIZATION.md) | Policy and approval boundaries |
| [End-to-End Workflow Acceptance](AION-X-END-TO-END-WORKFLOW-AND-WORKING-PRODUCT-ACCEPTANCE.md) | Acceptance criteria and witnessed workflow |
| [Judge Runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) | Judge-facing demo walkthrough |
| [Testnet Evidence](AION-X-TESTNET-EVIDENCE.md) | Transaction hashes and verification notes |
| [23-Payment Register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md) | 23 reported payments and record recovery status |
| [Technical Hardening](docs/AION-X-TECHNICAL-HARDENING.md) | Build, dependency and security hardening notes |
| [Render Deployment](docs/RENDER-HOSTING-DEPLOYMENT.md) | Hosting configuration and deployment evidence |
| [API Local Quickstart](docs/API-LOCAL-QUICKSTART.md) | Safe local API setup |
| [DoraHacks Submission Copy](docs/DORAHACKS-SUBMISSION-COPY.md) | Hackathon-aligned project description |

---

<p align="center">
  <strong>AION X</strong><br/>
  AI may initiate.<br/>
  Policies must authorize.<br/>
  Secure infrastructure must execute.<br/>
  Independent evidence must verify.
</p>

## AIX Utility Token Documentation

AION X's proposed three-character utility-token ticker is **AIX**. The token remains a design proposal: no issuance, Mainnet deployment, public sale, listing, audit or regulatory approval is claimed.

The complete token documentation set is maintained in [docs/token/](docs/token/README.md), including the whitepaper, tokenomics, utility and demand model, governance, treasury policy, Stellar issuance specification, security threat model, legal review framework, vesting schedule and Mainnet launch checklist.

**Proposed supply target:** 1,000,000,000 AIX. This is not an issued or independently verified supply. Stellar network fees remain payable in XLM. AIX must not bypass AION X authorization, human approval or wallet-owner signing controls.

### Stellar Security Audit Assurance

AION X now documents a version-specific independent audit policy aligned with Stellar's published audit model. Each audit must identify the exact component, version/commit, scope, findings, remediation and deployment parity. Stellar network-software audits are not AION X project audits. No AION X-specific external audit is claimed as completed.

See [AION X Stellar Security Audit Policy](docs/token/AION-X-STELLAR-SECURITY-AUDIT-POLICY.md) and the [AIX token documentation index](docs/token/README.md). Mainnet launch remains gated on project-specific independent review, legal approval and verified release evidence.
