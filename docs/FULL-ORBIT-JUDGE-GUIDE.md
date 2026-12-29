# AION X — Stellar Hacks: Full Orbit Judge Guide

> **Submission goal:** demonstrate a constrained agent-originated payment request on Stellar Testnet, governed by organisation policy and separate human approval, signed by the wallet owner, then independently reconciled against Stellar Horizon.
>
> **Evidence discipline:** this guide distinguishes implemented code, CI evidence, historical Testnet transfers and live proof still required. It does not claim autonomous signing, custody, Mainnet readiness, independent security assurance or production readiness.

## 1. What AION X does

AION X is an AI-agent wallet and payment-governance infrastructure prototype. It gives an organisation a controlled way to let a software agent request a payment without granting that agent authority to approve, sign or broadcast funds.

The governing sequence is:

**Agent identity → narrow credential → payment policy → separate human approval → wallet-owner signature → Stellar Testnet → independent Horizon reconciliation.**

The agent credential is not a wallet key. It is scoped to payment-intent creation only. The wallet owner remains the signing authority.

### Target users

- AI-agent developers building paid tool calls and machine-to-machine services.
- Businesses operating automated workflows that need spending limits and approval controls.
- Fintech and payment orchestration teams.
- Treasury and operations teams that need auditable payment authorisation and reconciliation.
- Wallet and developer-platform teams integrating Stellar.

### Why Stellar

The initial implementation uses Stellar Testnet and native XLM. Judges can independently inspect transaction hashes, payment operations and ledger inclusion using Stellar Horizon. The prototype does not claim Mainnet, multi-chain settlement or production stablecoin support.

## 2. Implemented components

The current implementation candidate contains:

- NestJS API, Prisma ORM, PostgreSQL schema and checked-in SQL migrations.
- Organisation identity, membership roles, authentication, MFA-related components and audit records.
- SEP-53 wallet identity linking and wallet-link rate limiting.
- Organisation-scoped agent creation, listing and lifecycle controls. New agents start PAUSED; OWNER/ADMIN can activate, pause or revoke.
- One-time short-lived agent credential issuance, metadata-only listing and credential revocation. Credential tokens are hashed at rest and shown once.
- Fixed least-privilege agent credential scope: `payments:intents:create`.
- Agent-authenticated payment-intent creation with organisation/agent binding, sponsor attribution, expiry, rate limits and status checks.
- Payment policy, exact-decimal amount validation, per-transaction and daily caps, idempotency, expiry handling and requester/sponsor self-approval prevention.
- Distinct human approval decisions.
- Browser wallet flow that asks the wallet owner to review and sign locally; AION X does not receive the private key.
- Pre-broadcast reservation of the exact signed transaction hash.
- Stellar Testnet submission and backend Horizon reconciliation against the approved intent.
- Treasury, Sentinel, Intelligence, Connect and Commerce foundations with evidence-labelled partial status; these modules are not represented as complete product surfaces.
- GitHub Actions for demo build, API identity checks and API/PostgreSQL validation.

### Important security boundary

Agent credentials can create payment intents only. They cannot approve payments, link wallets, sign, broadcast, reconcile, access human-session routes or access private keys. The sponsor/requester cannot approve their own request. A separate authorised human approves; the linked wallet owner explicitly signs.

This is a constrained agent-originated request workflow, not autonomous custody or autonomous signing.

## 3. How to run

### Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 16+ for the API.
- A dedicated disposable AION X database.
- An existing AION X user account with organisation membership.
- Two distinct authorised organisation members if the payment policy requires two approvals.
- A supported Varial/Stellar wallet configured for Stellar Testnet.
- Test XLM only; no Mainnet funds.

### Configure and start the API

Copy `apps/api/.env.example` to `apps/api/.env` and configure:

- `DATABASE_URL`: dedicated disposable PostgreSQL database.
- `MFA_ENCRYPTION_KEY`: securely generated base64-encoded 32-byte key.
- `CORS_ALLOWED_ORIGINS`: exact browser origin, e.g. `http://localhost:5173`.
- `WALLET_LINK_DOMAIN`: local browser host, e.g. `localhost:5173`.

Never point the demo at a production or shared database. Do not commit credentials or `.env`.

From the repository root:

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
npm run test:agents
npm run test:wallet-links:integration
npm run start:dev
```

The API listens at `http://localhost:3000/v1` by default. The demo requires a pre-provisioned user and organisation; public self-registration is not part of the judge demo.

### Start the browser demo

In a second terminal:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. The API base defaults to `http://localhost:3000/v1`. For a remote API, set `VITE_API_BASE_URL` to a dedicated HTTPS API URL ending in `/v1`. Do not use a production API as a staging substitute.

### Build

```bash
cd apps/demo
npm ci
npm run build
npm run preview
```

### Optional mobile WalletConnect configuration

Create `apps/demo/.env.local`:

```env
VITE_WALLETCONNECT_PROJECT_ID=your_public_walletconnect_project_id
```

Restrict allowed origins to the exact demo domain in the WalletConnect project settings. The project ID is public, not a wallet secret. The project owner reports 10 successful iPhone wallet connections. This is owner-reported testing; a successful build or connection alone does not independently prove return-to-app behaviour or full device compatibility.

## 4. Judge walkthrough

Use a dedicated Testnet wallet and a disposable AION X organisation. Record the exact application commit, UTC timestamp and sanitized evidence.

1. Sign in as an OWNER/ADMIN and select the organisation.
2. Create an agent. Confirm that its initial status is PAUSED.
3. Activate the agent and issue a short-lived credential. Capture the one-time token securely for the demo; do not publish it.
4. Open the credential list and confirm that only metadata is returned, never the secret token.
5. Submit an agent-originated payment intent through the Agent Management/runtime flow using that credential.
6. Demonstrate negative cases where feasible: wrong organisation, wrong agent, paused agent, revoked/expired credential, rate limit and over-policy-limit amount.
7. Confirm the sponsoring requester cannot approve its own intent.
8. Sign in as a different authorised organisation member and approve the request until the policy threshold is reached.
9. Return to the linked wallet owner. Review the exact destination, amount, asset, network and fee in the wallet.
10. Explicitly approve the signature in the wallet. AION X must not receive the private key.
11. Confirm the exact signed transaction hash is reserved before broadcast and the same signed transaction is submitted to Stellar Testnet.
12. Wait for backend Horizon reconciliation. The intent must not show CONFIRMED until the transaction and matching payment operation are verified.
13. Open the same transaction hash in Stellar Horizon or Stellar Expert and independently verify its status, operation and ledger.
14. Revoke the agent credential and verify subsequent requests using it are rejected.

A successful historical Testnet transfer is not proof that the current AION X agent-governed flow worked. The judge should link the same agent ID, intent ID, policy decision, approval records, wallet signature, reserved hash and reconciliation receipt.

If the browser closes after hash reservation or submission, do not create a new payment to retry. Refresh the existing intent and reconcile the already-reserved hash.

## 5. Historical Stellar Testnet evidence

The consolidated repository register records six distinct successful Testnet transaction hashes. Five known amounts total 32 XLM; one amount is unknown. The project owner has reported a seventh transfer and a 73 XLM balance difference, but the reviewed transaction-level record does not reconcile those claims. They must not be presented as verified totals.

These historical transactions show Testnet transfers. They are not automatically evidence that the transactions passed through the current AION X agent-originated workflow.

## 6. Security and trust model

- AI models and agent credentials do not receive wallet secret keys or unrestricted signing authority.
- The agent credential is least-privilege and bound to an organisation and agent.
- Credential secrets are shown once and stored as hashes.
- Agent status, expiry, revocation and rate limits are enforced.
- Payment policy and distinct human approvals are checked server-side.
- The requester/sponsor cannot approve their own payment.
- The wallet owner explicitly reviews and signs.
- The exact transaction hash is reserved before broadcast.
- Backend reconciliation checks transaction success and the matching native-XLM payment operation, source, destination, amount and memo.
- Audit events record relevant lifecycle and payment actions.
- Stellar Testnet-only restrictions are intentional.

This is not a production custody service. Do not use real funds. Production readiness requires independent security review, desktop wallet compatibility testing, independently reviewable mobile return-to-app evidence, operational monitoring and recovery procedures, legal/compliance review and a separately approved production release. The owner-reported ten iPhone connections should be retained as evidence, not presented as independent assurance.

## 7. Rubric alignment and remaining proof

| Judging area | Max | Evidence currently available | Additional proof required |
|---|---:|---|---|
| Working product | 30 | Agent lifecycle/permission grant/credentials, agent-originated intent API/UI, policy/approval workflow, wallet signing boundary, hash reservation, Horizon reconciliation logic, PostgreSQL integration coverage, green exact-head CI on the preceding application candidate | Clean-clone run; witnessed end-to-end agent-originated Testnet payment; desktop compatibility and independently reviewable mobile return-to-app evidence (owner reports 10 successful iPhone connections) |
| Innovation | 25 | Constrained agent credentials and governed payment workflow, sponsor attribution, separate approval and independent settlement verification | Judge-visible demonstration and clear comparison with ordinary wallet/API integrations |
| Market fit | 25 | Defined customer segments and a documented discovery/pilot hypothesis | Genuine interviews, observed usability/pilot session, measurable outcomes and willingness-to-pay evidence |
| Code quality | 20 | TypeScript/NestJS, Prisma migrations, unit/integration coverage, isolated PostgreSQL CI and Docker validation | Final combined-diff review, clean-clone reproducibility, independent security review and remediation/retest |

The 98/100 execution plan is a target, not a current score or guaranteed judge result: [AION X 98-Point Execution Plan](AION-X-98-POINT-EXECUTION-PLAN.md). Market hypotheses are not proof of demand, and green CI is not a substitute for live product or independent security evidence.

## 8. Submission checklist

- [ ] Public repository is accessible without credentials.
- [ ] README distinguishes implemented, partial and incomplete functionality.
- [ ] API setup, migrations and environment variables are documented without secrets.
- [ ] Demo runs from a clean clone against a disposable PostgreSQL database.
- [ ] Agent lifecycle and one-time credential workflow are demonstrated.
- [ ] Agent-originated payment intent is linked to the policy and approval records.
- [ ] Separate human approval and wallet-owner signature are demonstrated.
- [ ] The same Testnet transaction is independently verified through Horizon.
- [ ] Exact-head GitHub Actions checks are green.
- [ ] Live desktop wallet test is recorded.
- [x] Project owner reports 10 successful iPhone wallet connections (owner-reported; retain supporting evidence).
- [ ] Record and independently validate iPhone WalletConnect return-to-app behaviour.
- [ ] Complete desktop wallet compatibility test.
- [ ] Genuine customer interviews and at least one observed usability/pilot session are documented.
- [ ] Independent security review and any remediation/retest are documented.
- [ ] No Mainnet, custody, security certification or regulatory approval claims are made without evidence.

## 9. Current status

**Status: implemented agent-governed Stellar Testnet candidate; live judge proof and external validation remain open.**

The repository contains an agent identity/credential path and a governed payment-intent path. The agent can request, but cannot approve or sign. The human approval and wallet-owner signature remain explicit controls. The demo should be judged only on the exact candidate and workflow that can be reproduced and independently verified.
