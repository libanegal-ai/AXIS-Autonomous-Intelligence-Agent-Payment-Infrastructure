# AION X — Stellar Hacks: Full Orbit Judge Guide

> **Submission goal:** demonstrate a verifiable, human-governed Stellar Testnet payment workflow for AI-agent financial operations.
>
> **Evidence discipline:** this guide separates implemented code, independently verifiable network activity, and capabilities that remain incomplete. It does not claim a security audit, production readiness, or autonomous custody.

## 1. What AION X does

AION X is an AI-agent wallet and payment-governance infrastructure prototype. It is designed for organisations that want software agents to prepare payment requests without giving those agents unrestricted authority over funds or private keys.

The core rule is:

**Agents may request. Server-side policy evaluates. Humans authorize. A wallet owner signs. Stellar settles. Independent evidence verifies.**

### Target users

- AI-agent developers building paid tool calls and machine-to-machine services.
- Businesses operating autonomous workflows that need spending limits and approval controls.
- Platforms and merchants accepting programmatic payments.
- Treasury and operations teams that need auditable payment authorization and reconciliation.

### Why Stellar

The prototype uses Stellar Testnet and native XLM for its initial payment demonstration. Stellar provides a public ledger where a judge can independently inspect transaction hashes, payment operations, and ledger inclusion. The initial implementation deliberately avoids claiming multi-chain support or production stablecoin settlement.

## 2. Implemented components

The repository contains the following implementation areas on the Full Orbit candidate branch:

- NestJS API foundation and health endpoint.
- Prisma ORM with PostgreSQL schema and ordered SQL migrations.
- Organisation identity, membership roles, authentication, session/MFA-related components, and audit records.
- SEP-53 wallet identity linking and wallet-link rate limiting.
- Payment-governance API modules for XLM Testnet policy configuration, payment-intent creation, approval decisions, submission recording, and Horizon reconciliation.
- Payment validation including positive decimal parsing, Stellar public-key validation, organisation policy limits, daily reservation checks, idempotency-key handling, expiry handling, and prevention of requester self-approval.
- Browser demo using the Varial wallet / Stellar Wallets Kit, native XLM Testnet transactions, transaction read-back and operation verification.
- GitHub Actions validation workflows for API build, Prisma migration validation, PostgreSQL integration tests, identity/wallet-link tests, payment tests, and demo build.

**Important integration boundary:** the current browser payment demo still applies its payment checks locally and asks the connected wallet owner to sign. The browser demo is not yet fully wired end-to-end to the backend payment-policy, approval, signing-coordination, and reconciliation lifecycle. The backend payment-governance API and the browser demo must not be presented as one already-integrated autonomous execution path.

## 3. How to run the demo

### Requirements

- Node.js 22 or newer.
- npm.
- A modern browser.
- Varial wallet (formerly Freighter) configured for Stellar Testnet.
- Test XLM from a Stellar Testnet faucet.
- No mainnet funds are needed or requested.

### Start the browser demo

From the repository root:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Build the browser demo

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

The WalletConnect project must allow the exact HTTPS demo origin. This is a public client identifier, not a wallet secret. A local build is not proof of live mobile wallet compatibility or successful return-to-app behaviour.

### Optional API setup

The API uses PostgreSQL through Prisma. Copy `apps/api/.env.example` to `apps/api/.env` and set a dedicated test/staging PostgreSQL `DATABASE_URL`. Never use the AXIS Battery database or a production database for this project.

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

The migration command applies the repository's checked-in migrations to the database named by `DATABASE_URL`. Review the target database before running it. Do not commit `.env` or connection strings.

## 4. Judge walkthrough

1. Clone the public repository and follow the browser-demo instructions above.
2. Configure a Stellar Testnet wallet in Varial.
3. Confirm the wallet is on Stellar Testnet and has test XLM.
4. Enter a valid Stellar Testnet destination and the demo's permitted amount.
5. Inspect the transaction details in the wallet before approving. Reject any transaction whose source, destination, asset, amount, network, or fee is unexpected.
6. After signing and submission, wait for the demo to read the transaction and payment operation back from Horizon.
7. Open the displayed transaction hash in Stellar Horizon or Stellar Expert and independently confirm successful status and ledger inclusion.
8. Review the API and test workflows separately; do not infer that a manually wallet-signed browser payment passed through the backend governance API.

### Stellar Testnet evidence

The repository's consolidated evidence register lists the recorded transaction hashes, explorer references, ledgers, timestamps, and fees. It currently documents six distinct successful Testnet transactions. Five recorded amounts total 32 XLM; one transaction amount is marked unknown. A seventh payment and a reported 73 XLM balance difference are not reconciled in the available transaction-level evidence.

The documented 10 XLM payment can be inspected here:

- [Stellar Horizon transaction](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be)

These transactions are evidence of successful Testnet transfers. They are **not**, by themselves, proof that the transactions were created, approved, signed, and reconciled by the AION X backend payment-governance lifecycle.

## 5. Security and trust model

- AI models do not receive wallet secret keys or unrestricted signing authority.
- The connected wallet retains key control and requires explicit human review/signature in the browser demo.
- Backend payment policy and approval endpoints are distinct from wallet signing.
- Organisation context and role checks protect API operations.
- Payment intents use idempotency keys to prevent accidental duplicate requests.
- Per-transaction and daily limits are checked against the organisation's enabled XLM Testnet policy.
- The requester cannot approve their own payment.
- Payment state transitions, submission records, and Horizon reconciliation are represented in the backend service.
- Testnet-only restrictions are intentional for this hackathon prototype.

This is not a production custody service. Do not use real funds. Production deployment would require an independent security review, key-management design, operational controls, legal/compliance review, and live compatibility testing.

## 6. Rubric alignment and remaining proof

| Judging area | Max | Evidence available | Remaining work before claiming completion |
|---|---:|---|---|
| Working product | 30 | Browser demo; wallet signing; Horizon read-back; API modules; PostgreSQL migrations and CI tests | Complete backend-to-browser governed payment integration; verify clean clone/run; live desktop and mobile wallet tests |
| Innovation | 25 | Agent-oriented payment policy, approval, idempotency, wallet boundary, and public Stellar verification | Demonstrate a complete agent-originated workflow and compare it clearly with ordinary wallet checkout |
| Market fit | 25 | Defined developer, merchant, platform, and operations users; payment-governance problem | Validate with real target users; document interviews, pilot demand, pricing hypothesis, and measurable use cases |
| Code quality | 20 | TypeScript/NestJS, Prisma schema/migrations, unit/integration workflows, documented security boundaries | Ensure all exact-head checks pass; review dependencies and threat model; independent security review; remove stale docs |

No numerical score is claimed here. Judges determine the score, and only work they can run or independently verify should be counted.

## 7. Hackathon submission checklist

- [ ] Public repository is accessible without credentials.
- [ ] README accurately explains what works, what is mocked, and how to run it.
- [ ] One-command demo startup is documented.
- [ ] Required environment variables are listed without secrets.
- [ ] Demo runs from a clean clone using the documented commands.
- [ ] Stellar Testnet transaction hashes are included and independently verifiable.
- [ ] Backend payment-governance lifecycle is integrated with the demo, or the limitation is prominently disclosed.
- [ ] Exact-head CI is green.
- [ ] Live Varial desktop wallet test is recorded.
- [ ] Live Varial mobile / WalletConnect return-to-app test is recorded.
- [ ] Independent security review findings are addressed or clearly disclosed.
- [ ] No production/mainnet, security certification, or regulatory approval claims are made without evidence.

## 8. Current status

**Status: advanced hackathon prototype; not yet a fully integrated, production-ready autonomous payment system.**

The strongest next engineering priority is to connect the browser demo to the backend payment lifecycle so a judge can follow one traceable record from agent request through policy evaluation, distinct human approvals, wallet-owner signing, transaction-hash reservation, Horizon verification, and final reconciliation. Until that full path is demonstrated and tested, AION X must describe the browser demo and backend governance API as separate but related components.
