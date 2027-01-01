<div align="center">

# AION X

### GOVERNED AI AGENT PAYMENTS & FINANCIAL INFRASTRUCTURE

**Intelligence That Acts. Payments That Verify. Infrastructure That Scales.**

*An agent-wallet and payment-control infrastructure built around enforceable policy, distinct human authorization and independently verifiable settlement.*

**Axis Ledger Lab Ltd** · Stellar Testnet · Render

[Project overview](docs/AION-X-PROJECT-SUMMARY.md) · [Architecture](docs/AION-X-TECHNICAL-ENGINEERING-BLUEPRINT.md) · [Evidence](AION-X-TESTNET-EVIDENCE.md) · [Judge runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)

</div>

---

## 01 — Executive overview

AION X is building a governed financial execution layer for AI agents. It enables an agent to prepare a payment request while keeping authorization, wallet signing and settlement verification outside the agent's authority.

The product is centred on **Agent Wallet with Real Limits**: scoped agent credentials, deterministic spending policy, separation of duties, wallet-owner signing and auditable payment reconciliation.

> **AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

**The problem:** Businesses want to automate financial workflows, but unrestricted agent access to funds creates unacceptable risks around unauthorized spending, key exposure, duplicate execution and weak accountability.

**The approach:** Give agents a narrow request capability, not custody or signing authority. Enforce policy and human authorization in trusted application services, then verify the resulting transaction against Stellar network evidence.

## 02 — Product at a glance

| | Current scope |
|---|---|
| Product category | AI agent wallet and governed payment infrastructure |
| Primary use case | Controlled agent-originated payment requests |
| Initial network | Stellar Testnet |
| Demonstrated asset | Native XLM |
| Wallet integration | `@stellar/varial-sdk` `7.0.0` |
| Blockchain SDK | `@stellar/stellar-sdk` `17.5.0` |
| API | NestJS |
| Persistence | Prisma + PostgreSQL |
| Hosting direction | Render |
| Development status | Active development and Testnet demonstration |

**Naming note:** AION X is a product of Axis Ledger Lab Ltd. It is not the separate Stellar ecosystem DeFi protocol named AXIS.

## 03 — Governed payment lifecycle

```mermaid
flowchart LR
    A["AI Agent"] -->|"Payment intent only"| B["Agent Identity & Credential"]
    B --> C["Policy Engine"]
    C --> D{"Policy decision"}
    D -->|"Reject / hold"| X["Denied or pending"]
    D -->|"Eligible"| E["Distinct Human Approval"]
    E --> F["Wallet-owner authorization"]
    F --> G["Wallet signing"]
    G --> H["Stellar Testnet"]
    H --> I["Horizon verification"]
    I --> J["Reconciliation & audit evidence"]
```

The boundaries are intentional:

- Agent credentials can create payment intents only.
- Agents cannot approve requests, link wallets, reserve transaction hashes, sign, broadcast, reconcile or access wallet keys.
- The requester cannot approve their own request where distinct approval is required.
- Wallet-owner signing remains separate from agent identity and application policy.
- A transaction is not considered reconciled merely because it was submitted or returned a transaction hash.

## 04 — Five product pillars

| Pillar | Responsibility |
|---|---|
| **AION Agent Wallet** | Agent identity, scoped credentials, wallet connectivity and spending controls |
| **AION Payment Infrastructure** | Payment intent lifecycle, policy orchestration and network execution boundaries |
| **AION Payments Intelligence** | Transaction visibility, audit evidence, monitoring and reconciliation |
| **AION Treasury & Cross-chain** | Treasury workflows and future validated asset/network expansion |
| **AION Trust & Security** | Identity, least privilege, approval separation, key isolation and governance |

The five pillars describe the product architecture. They do not imply that every roadmap capability is already implemented.

## 05 — Architecture and implementation

AION X is organised as a modular system with explicit trust boundaries. The current stack favours clear module ownership and reliable persistence over premature microservice separation.

| Layer | Current direction |
|---|---|
| Experience | Web demo and operator workflows |
| Identity | Organization access, roles, MFA and agent credentials |
| API | NestJS application services and scoped endpoints |
| Policy | Transaction limits, approval separation and policy decisions |
| Wallet | Wallet ownership linking and owner-controlled signing |
| Blockchain | Stellar SDK and Testnet transaction handling |
| Verification | Horizon transaction and operation checks |
| Data | PostgreSQL, Prisma and append-only audit evidence |
| Operations | Render hosting, CI checks and deployment runbooks |

**Current code areas:** `apps/api/src/identity/`, `apps/api/src/financial-policy/`, `apps/api/src/wallet/`, `apps/api/src/stellar/` and `apps/api/src/signing/`; the demo is in `apps/demo/`.

## 06 — Evidence-led delivery status

### Testnet payment reconciliation — 1 January 2027

<details>
<summary><strong>Payment evidence summary</strong></summary>

| Evidence class | Count | Status |
|---|---:|---|
| Earlier transactions | 12 | Independently verified against Horizon at `2026-12-29T18:23:00Z` |
| Additional 31 Dec payments | 11 | Reported by project owner |
| Recovered 31 Dec hashes (#16–#23) | 8 | Owner-supplied; fresh Horizon transaction and operation checks pending |
| Original 31 Dec records (#13–#15) | 3 | Exact source summaries and hashes still need restoration |
| Additional 1 Jan record (#24) | 1 | Owner-supplied 50 XLM summary; fresh Horizon check pending |
| **Owner-reported aggregate** | **24** | **Only the original 12 are documented as Horizon-verified** |

The 12 earlier verified transactions total **3,143.0000000 XLM**. The recovered 31 December summaries and the new 1 January summary remain owner-reported until rechecked against Horizon. This draft also contains older transaction-summary pages whose numbering does not align with the current `main` evidence register; they are not counted separately pending reconciliation.

See the [payment register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md), [consolidated Testnet evidence](AION-X-TESTNET-EVIDENCE.md) and [evidence index](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md).

</details>

### Implementation and verification matrix

| Area | Recorded status | Evidence location |
|---|---|---|
| Identity, MFA, RBAC, rate limiting and audit chain | Implemented; unit tests recorded passing | `apps/api/src/identity/` |
| Agent credentials and payment-intent boundary | Scoped API path implemented; automated checks recorded | [Agent credential runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) |
| Policy engine and approval separation | Implemented; unit tests recorded passing | `apps/api/src/financial-policy/` |
| Wallet, Stellar SDK, XDR and custody boundary | Implemented modules; unit tests recorded passing | `apps/api/src/wallet/`, `src/stellar/`, `src/signing/` |
| Demo UI | Build recorded passing; current browser walkthrough still required | `apps/demo/` |
| PostgreSQL | Prior CI record: 7/7 migrations applied; 17 application tables | [Project summary](docs/AION-X-PROJECT-SUMMARY.md) |
| Dependency audit | Prior recorded result: API 0 vulnerabilities; demo 0 high, 2 moderate | Audit output in project records |
| End-to-end governed agent payment | **Open evidence gate** | [Release status](AION-X-FINAL-RELEASE-STATUS.md) |

**Evidence discipline:** Test results, deployment observations, wallet transfers and a complete agent-governed payment are different evidence classes. A successful Testnet transfer does not by itself prove agent initiation, policy enforcement or end-to-end application reconciliation.

## 07 — Demo, hosting and developer quickstart

- **Render demo (historical deployment record):** https://aion-x-full-orbit-demo.onrender.com
- **Render API (historical deployment record):** https://aion-x-api-knbr.onrender.com
- **API health endpoint:** https://aion-x-api-knbr.onrender.com/v1/health
- **DoraHacks project:** https://dorahacks.io/build/56947

The latest deployment identifiers and smoke-test results recorded in this repository are dated **29 December 2026**. They are historical observations, not a fresh live-status assertion. See [Render hosting and deployment](docs/RENDER-HOSTING-DEPLOYMENT.md).

### Run the demo locally

```bash
cd apps/demo
npm ci
npm run dev
```

No secrets are required for the demo UI. Open the local URL printed by Vite.

### Validate and test the API

Run from `apps/api` with a disposable PostgreSQL database available:

```bash
npm ci
export DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public"
npx prisma validate
npx prisma generate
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

### API environment configuration

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `MFA_ENCRYPTION_KEY` | 32-byte base64 key for TOTP-secret encryption |
| `CORS_ORIGINS` | Exact allowed browser origins |
| `WALLET_LINK_DOMAIN` | Canonical frontend hostname for SEP-53 challenges; required in production |
| `AION_X_BOOTSTRAP_SECRET` | Optional one-time 32+ character first-owner bootstrap secret; remove after bootstrap |
| `PORT` | HTTP port; defaults to `3000` |

Never commit production secrets. The HTTPS wallet-link origin must be included in `CORS_ORIGINS`.

## 08 — Security and operational principles

1. **Least privilege:** agent credentials are scoped and cannot sign or approve.
2. **Separation of duties:** request creation and human approval are distinct actions.
3. **Key isolation:** private keys remain outside model prompts and agent runtime credentials.
4. **Deterministic policy:** limits and approval rules are enforced by application services, not model instructions.
5. **Idempotency:** duplicate requests must not create duplicate execution.
6. **Auditability:** sensitive actions and policy decisions are recorded in an append-only audit trail.
7. **Independent verification:** compare transaction and payment-operation details with Horizon.
8. **Fail closed:** missing production wallet-link configuration must not silently fall back to an unsafe origin.

## 09 — Release gates and limitations

The following are explicitly **not claimed complete**:

- A witnessed, current, single-session agent-ID-to-payment-intent-to-policy-to-distinct-approval-to-wallet-signing-to-Horizon-to-reconciliation demonstration.
- A clean-clone, clean-browser judge walkthrough against the current deployed build.
- Full current-deployment desktop and mobile wallet compatibility evidence. The project owner has reported ten successful iPhone WalletConnect connection attempts; this is retained as reported device evidence, not treated as proof that every return-to-app and end-to-end payment path is complete.
- Recovery of the two missing 31 December transaction hashes and fresh Horizon transaction/operation checks for the nine newer records.
- Documented customer interviews or a pilot.
- Formal independent security-review findings and signed release approval.

**Current limitations:** Stellar Testnet and native XLM only for the implemented payment demonstration. No Mainnet production capability, customer validation, regulatory approval, custody authorization, independent security certification or production readiness is claimed.

## 10 — Roadmap boundaries

| Direction | Status |
|---|---|
| Stellar Testnet + native XLM | Current demonstrated network/asset scope |
| USDC | Future direction; issuer, network, legal and technical validation required |
| Soroban smart accounts | Research / future implementation |
| x402 / MPP settlement | Roadmap; not claimed live |
| Cross-chain treasury | Research / future implementation |
| Ethereum and Solana | Future network research; no production support claimed |
| Confidential Tokens | Roadmap / ecosystem exploration |

## 11 — Documentation and judge navigation

| Need | Document |
|---|---|
| Product overview | [AION X project summary](docs/AION-X-PROJECT-SUMMARY.md) |
| Documentation directory | [Documentation index](docs/README.md) |
| Technical architecture | [Engineering blueprint](docs/AION-X-TECHNICAL-ENGINEERING-BLUEPRINT.md) |
| Security model | [Technical hardening](docs/AION-X-TECHNICAL-HARDENING.md) |
| Agent runtime | [Agent credential runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) |
| Wallet ownership | [SEP-53 wallet linking](docs/WALLET-LINK-SEP53.md) |
| First-owner setup | [Bootstrap guide](docs/FIRST-OWNER-BOOTSTRAP.md) |
| Judge walkthrough | [Working Product runbook](AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md) |
| Acceptance criteria | [End-to-end workflow acceptance](AION-X-END-TO-END-WORKFLOW-AND-WORKING-PRODUCT-ACCEPTANCE.md) |
| Release gates | [Final release status](AION-X-FINAL-RELEASE-STATUS.md) |
| Payment evidence | [Consolidated Testnet evidence](AION-X-TESTNET-EVIDENCE.md) |
| Submission copy | [DoraHacks submission summary](docs/DORAHACKS-SUBMISSION-COPY.md) |
| Hosting | [Render deployment record](docs/RENDER-HOSTING-DEPLOYMENT.md) |

---

<div align="center">

**AION X · Axis Ledger Lab Ltd**

*Intelligence That Acts. Payments That Verify. Infrastructure That Scales.*

</div>
