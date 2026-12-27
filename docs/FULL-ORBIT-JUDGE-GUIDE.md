# AION X — Stellar Hacks: Full Orbit Judge Guide

> **Submission goal:** demonstrate an API-backed, human-governed Stellar Testnet payment workflow with organisation policy, distinct approvals, wallet-owner signing, pre-broadcast hash reservation, and independent Horizon reconciliation.
>
> **Evidence discipline:** this guide separates implemented code, independently verifiable network activity, and capabilities that remain incomplete. It does not claim autonomous agent execution, a security audit, production readiness, or autonomous custody.

## 1. What AION X does

AION X is an AI-agent wallet and payment-governance infrastructure prototype. It is designed for organisations that need software agents and automated workflows to request payments without giving AI models unrestricted authority over funds or private keys.

The core rule is:

**A request is evaluated by server-side policy. Distinct humans authorize it. The wallet owner signs. Stellar settles. Independent evidence verifies.**

The current Full Orbit demo is operator-triggered. It demonstrates the governed payment lifecycle, but it does not yet run an autonomous agent runtime that independently originates payment requests.

### Target users

- AI-agent developers building paid tool calls and machine-to-machine services.
- Businesses operating automated workflows that need spending limits and approval controls.
- Platforms and merchants accepting programmatic payments.
- Treasury and operations teams that need auditable payment authorization and reconciliation.

### Why Stellar

The prototype uses Stellar Testnet and native XLM for its initial payment demonstration. A judge can independently inspect transaction hashes, payment operations, and ledger inclusion using Stellar Horizon or a Stellar explorer. The initial implementation does not claim multi-chain support or production stablecoin settlement.

## 2. Implemented components

The repository contains:

- NestJS API and health endpoint.
- Prisma ORM, PostgreSQL schema, and checked-in SQL migrations.
- Organisation identity, membership roles, authentication, MFA-related components, and audit records.
- SEP-53 wallet identity linking and wallet-link rate limiting.
- XLM Testnet payment policy configuration, payment-intent creation, distinct human approval decisions, submission recording, and Horizon reconciliation.
- Exact-decimal amount validation, Stellar public-key validation, organisation per-transaction and daily limits, idempotency, expiry handling, and requester self-approval prevention.
- Browser demo that calls the payment API, links a wallet, requests approvals, constructs the transaction, asks Varial / Stellar Wallets Kit for a human signature, validates the signed XDR locally, reserves the transaction hash with the API before broadcast, submits to Testnet, and requests backend Horizon reconciliation.
- GitHub Actions workflows for demo build and API/PostgreSQL validation.

### Important capability boundary

The browser and backend are connected for the governed payment flow. However, the demo payment is initiated by an authenticated human operator. It does not yet demonstrate an autonomous AI agent invoking a tool with its own issued credential or originating the request without a human operator. The API accepts an optional `agentId` association for an already-active agent, but the current demo does not create or select an agent.

The wallet remains the signing authority. AION X does not receive the user's private key, and no autonomous signing or custody capability is claimed.

## 3. How to run

### Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 16+ for the API.
- An existing AION X account with organisation membership.
- Two distinct authorised organisation members if the policy requires two approvals.
- Varial wallet (formerly Freighter) configured for Stellar Testnet.
- Test XLM in the signing wallet.
- No Mainnet funds.

### Start the API

Copy `apps/api/.env.example` to `apps/api/.env` and configure:

- `DATABASE_URL`: dedicated disposable AION X PostgreSQL database.
- `MFA_ENCRYPTION_KEY`: securely generated base64-encoded 32-byte key.
- `CORS_ALLOWED_ORIGINS`: exact browser origin, e.g. `http://localhost:5173`.
- `WALLET_LINK_DOMAIN`: local browser host, e.g. `localhost:5173`.

Do not use the AXIS Battery database or a production database. Do not commit credentials or `.env`.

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
npm run test:wallet-links:integration
npm run start:dev
```

The API listens at `http://localhost:3000/v1` by default. The demo requires an already provisioned user account and organisation membership; public self-registration is not part of this demo runbook.

### Start the browser demo

In a second terminal:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. The API base defaults to `http://localhost:3000/v1`. For a remote API, configure `VITE_API_BASE_URL` as an HTTPS URL ending in `/v1`.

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

Allow the exact HTTPS demo origin in the WalletConnect project settings. The ID is public, not a wallet secret. A successful build does not prove live mobile compatibility or return-to-app behaviour.

## 4. Judge walkthrough

1. Start the API against a dedicated PostgreSQL database with migrations applied.
2. Start the browser demo and authenticate with an existing AION X user.
3. Select the organisation. An OWNER/ADMIN can configure the XLM Testnet policy.
4. Connect Varial on Stellar Testnet and verify/link the wallet through the one-time SEP-53 challenge.
5. Enter a valid destination and amount, then create a payment intent.
6. Sign in as a different authorised organisation member and approve the intent. Repeat until the policy's distinct approval threshold is reached.
7. Return to the linked signing account, refresh the queue, and choose **Sign & submit with wallet** for the APPROVED intent.
8. Review the recipient, amount, and fee in Varial. Approve only if all details are correct.
9. The browser validates the signed transaction envelope and records its exact hash with the API before broadcasting.
10. Wait for the API to reconcile the transaction and payment operation against Stellar Horizon. The demo should show CONFIRMED and the final ledger receipt.
11. Open the transaction hash in Stellar Horizon or Stellar Expert and independently verify it.

If the browser closes after hash reservation or submission, do not create a new payment to retry. Refresh the existing intent and retry reconciliation of the reserved hash.

### Stellar Testnet evidence

The repository's consolidated evidence register documents six distinct successful Testnet transactions. Five recorded amounts total 32 XLM; one amount is unknown. A seventh payment and the reported 73 XLM balance difference are not reconciled in the available transaction-level evidence.

The documented 10 XLM payment can be inspected here:

- [Stellar Horizon transaction](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be)

These historical transactions demonstrate successful Testnet transfers. They are not, by themselves, proof that they traversed the current AION X policy and approval workflow. A judge should run the current demo and inspect the transaction created by that run to verify the integrated lifecycle.

## 5. Security and trust model

- AI models do not receive wallet secret keys or unrestricted signing authority.
- The connected wallet owner explicitly reviews and signs the transaction.
- API payment actions require authentication and organisation context; role checks protect administrative and payment operations.
- Policy limits and distinct human approvals are checked server-side.
- The requester cannot approve their own payment.
- Payment intents use idempotency keys.
- The exact transaction hash is reserved before broadcast, preventing a retry from replacing the approved intent with a different hash.
- Backend reconciliation checks transaction success, source, exactly one matching native-XLM payment operation, destination, amount, and memo.
- Audit events record policy and payment lifecycle actions.
- Testnet-only restrictions are intentional.

This is not a production custody service. Do not use real funds. Production readiness requires independent security review, live desktop/mobile wallet compatibility testing, operational monitoring and recovery procedures, legal/compliance review, and a separately approved production release.

## 6. Rubric alignment and remaining proof

| Judging area | Max | Evidence available | Remaining work before claiming completion |
|---|---:|---|---|
| Working product | 30 | API-backed policy, payment intents, approvals, wallet link, human signing, pre-broadcast hash reservation, Horizon reconciliation, PostgreSQL integration tests | Run clean-clone demo against isolated PostgreSQL; capture end-to-end evidence; live desktop and mobile wallet tests |
| Innovation | 25 | Server-side agent-oriented payment governance with human approval and user-controlled wallet signing | Add and demonstrate a genuine agent-originated request/tool-call identity lifecycle; validate novelty against alternatives |
| Market fit | 25 | Defined developer, merchant, platform, and operations users with a clear governance problem | Conduct target-user interviews; document pilot demand, pricing hypothesis, and measurable use cases |
| Code quality | 20 | TypeScript/NestJS, Prisma migrations, unit/integration workflows, explicit security boundaries | Ensure exact-head CI is green; dependency and threat-model review; independent security review; resolve stale documentation |

No numerical score is claimed. Judges determine the score, and only work they can run or independently verify should be counted. The [Market Fit and Pilot Validation Plan](MARKET-FIT-AND-PILOT-PLAN.md) defines customer hypotheses and a discovery plan; it is not evidence of completed interviews, pilots, revenue, or customer commitments.

## 7. Submission checklist

- [ ] Public repository is accessible without credentials.
- [ ] README accurately explains implemented, incomplete, and mocked functionality.
- [ ] One-command browser demo startup is documented.
- [ ] API setup, migrations, and required environment variables are documented without secrets.
- [ ] Demo runs from a clean clone against a disposable PostgreSQL database.
- [ ] Current demo payment is initiated, approved, signed, submitted, and reconciled successfully.
- [ ] Stellar Testnet transaction hash is independently verifiable.
- [ ] Exact-head GitHub Actions checks are green.
- [ ] Live Varial desktop wallet test is recorded.
- [ ] Live Varial mobile / WalletConnect return-to-app test is recorded.
- [ ] Genuine agent-originated request capability is implemented or clearly marked as future work.
- [ ] Independent security review findings are addressed or clearly disclosed.
- [ ] No production/Mainnet, security certification, or regulatory approval claims are made without evidence.

## 8. Current status

**Status: integrated human-governed Stellar Testnet payment prototype; not yet an autonomous agent execution product or production-ready financial service.**

The current browser demo is connected to the backend payment lifecycle. The main remaining product gap for the AI-agent proposition is a real agent-originated request path with agent identity/credential and permission controls, demonstrated end-to-end without misrepresenting a human operator request as autonomous agent activity. Other remaining release evidence includes exact-head CI, clean-clone testing, live desktop/mobile wallet compatibility, and independent security review.
