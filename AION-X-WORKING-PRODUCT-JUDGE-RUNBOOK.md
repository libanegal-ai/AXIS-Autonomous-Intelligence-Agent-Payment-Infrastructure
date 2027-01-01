# AION X — Full Orbit Judge Runbook

**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure  
**Organisation:** Axis Ledger Lab Ltd  
**Network demonstrated:** Stellar Testnet  
**Hosting:** Render  
**Last updated:** 1 January 2027

## 1. Public project links

- **GitHub repository:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **Full Orbit Render demo:** https://aion-x-demo.onrender.com
- **Render API health endpoint:** https://aion-x-api-knbr.onrender.com/v1/health
- **Stellar Testnet evidence:** [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md)
- **DoraHacks submission:** https://dorahacks.io/build/56947

The Full Orbit static demo is service `srv-dcq0u4ijnfac73drpkeg`, from branch `submission/full-orbit-final-ready` and root `apps/demo`; its latest recovery deploy `dep-dcq19k2jnfac73dt03vg` is `live` from commit `47df56c55d81e81a630eff7eeb3bea2832b55454` (finished `2026-12-29T20:15:37Z`). The API is service `srv-dcptlj59fdbs73csum1g`, deployed from `main` at commit `d23fe396bab222d4f932579a30125fd475f1965b`, Render deploy `dep-dcq1219ksfps73fhvuug`, reported `live` (finished `2026-12-29T19:59:57Z`). The API startup applied all seven Prisma migrations; the latest inspected database state had 17 application tables, 7 applied migrations and 0 incomplete migrations. GitHub Actions run [52602170775](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52602170775) passed public API health (HTTP 200), demo-origin CORS preflight and demo HTTP (200) checks. Demo CI run [52604824524](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52604824524) also passed for the latest payment-recovery change. These checks do not replace a clean authenticated judge walkthrough or a witnessed governed payment.

Render deployment status alone does not prove the end-to-end application workflow or release gates pass.

## 2. What AION X is

AION X is building governed payment infrastructure for AI agents. Agents may prepare payment intents, but they must not independently approve, sign or broadcast transactions or access wallet private keys.

**Core principle:** AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

The initial implementation scope is Stellar Testnet and native XLM payment demonstrations. USDC and other networks are roadmap directions only until their technical, issuer, legal and operational requirements are validated.

## 3. Judge walkthrough

Use the live demo to inspect the currently deployed interface and available flows. Do not assume a control is functional merely because it appears in the UI.

For any available wallet demonstration:

1. Open the Render demo.
2. Connect a supported wallet using the wallet flow shown by the application.
3. Confirm the connected account and that the network is Stellar Testnet.
4. Review the payment details before signing.
5. Only the wallet owner should approve and sign a transaction.
6. After submission, open the transaction hash in Stellar Horizon.
7. Confirm the network, successful status, ledger and operation details.

If a step is unavailable or fails, report the observed result. Do not substitute screenshots, mock responses or historical transactions as proof that the current live flow succeeded.

To exercise the machine-agent path in the browser, authenticate a human API account, select the same organization and agent bound to an active `payment_intents:create` credential, and enter that credential in the optional runtime-credential field. The UI sends it only to the API over HTTPS and clears it after successful intent creation; it is not written to session storage. If policy requires approval, a different OWNER or ADMIN can approve the pending intent in the UI. The API enforces issuer/requester separation. Use [Agent Credential Runtime](docs/AGENT-CREDENTIAL-RUNTIME.md) for credential lifecycle details.

### Reproducible backend workflow test (not a live payment)

For a database-backed check of the governed API path, use a disposable PostgreSQL database and run from `apps/api`:

```bash
npm ci
npx prisma generate
DATABASE_URL="postgresql://LOCAL_USER:LOCAL_PASSWORD@localhost:5432/aion_x_judge?schema=public" npx prisma migrate deploy
DATABASE_URL="postgresql://LOCAL_USER:LOCAL_PASSWORD@localhost:5432/aion_x_judge?schema=public" npm run test:integration
```

The governed-agent integration test exercises credential-derived agent identity, SEP-53 wallet-link verification, policy-gated intent creation, issuer self-approval rejection, distinct human approval, persisted reconciliation and audit verification. It stubs the Horizon HTTP response and does **not** sign or broadcast a real Stellar payment. Use a disposable local database only; never put actual credentials in logs or this document.

## 4. Transaction evidence

**The project owner reports 23 successful Stellar Testnet payments in total: 12 earlier payments plus 11 additional payment summaries submitted on 31 December 2026.** This is the correct project-reported count; it must not be reduced to 12.

Evidence status is stated precisely:
- **12 / 12 earlier payments:** complete hashes and reported Horizon verification, totalling **3,143.0000000 XLM**.
- **11 additional payments (#13–#23):** owner-reported successful summaries from 31 December 2026. The repository has recovered and indexed complete summary details for **#16–#23 (8 records)**. The original summaries for **#13–#15 (3 records)** still need to be restored into the public register. Do not invent their hashes or claim all 23 have been independently re-queried from Horizon.

Use [AION-X-23-TESTNET-PAYMENTS-REGISTER.md](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md) for the complete count and recovered records, and [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) for the canonical evidence summary. The original 12-payment index is [here](docs/evidence/AION-X-12-TESTNET-TRANSACTIONS.md); rows 9 and 10 were recovered directly from the source account's Horizon transaction history.

A successful Testnet transfer proves a network transaction, not that the AION X agent-policy-approval workflow initiated it.

## 5. Local API quickstart

The API quickstart is documented at [docs/API-LOCAL-QUICKSTART.md](docs/API-LOCAL-QUICKSTART.md).

High-level steps:

1. Install Node.js 22 or newer, npm and PostgreSQL.
2. Change directory to `apps/api`.
3. Install the exact locked dependencies with `npm ci`.
4. Copy `.env.example` to `.env` and configure a disposable local PostgreSQL database.
5. Generate a local MFA encryption key; never commit secrets.
6. Generate Prisma client and prepare only a disposable local database.
7. Start the API using `npm run start:dev`.
8. Check `http://localhost:3000/v1/health`.

Follow the quickstart exactly. Never run schema-push or destructive database commands against a shared or production database.

## 6. Architecture and trust boundary

The intended governed payment lifecycle is:

```text
Agent identity
  -> Payment intent
  -> Permission and policy validation
  -> Distinct human approval, when required
  -> Wallet-owner authorization and signing
  -> Stellar network submission
  -> Horizon verification
  -> Internal reconciliation and audit evidence
```

Agent credentials are intended to be least-privilege. An agent must not approve its own request, access wallet keys, sign, broadcast or reconcile a payment. The wallet owner retains control of signing.

This lifecycle is the product's security model. Do not claim every stage is implemented end-to-end unless the current code and reproducible tests demonstrate it.

## 7. Known limitations and release gates

- The live Render PostgreSQL resource now has **17 application tables**. The API startup applied all seven checked-in migrations; `_prisma_migrations` shows 7 applied and 0 incomplete.
- A foundational baseline migration precedes AuthSession, MFA, audit-chain and policy/payment migrations. The payment-authorization source-address migration now has a unique timestamp (`20261226061000`) to avoid duplicate migration prefixes. The audit-chain migration intentionally refuses to run when legacy `AuditEvent` rows exist; preserve this safeguard.
- The project reports **23** successful Testnet payments (12 earlier records plus 11 submitted on 31 December). The 12 earlier records are documented as Horizon-verified; 8 of the 11 additional summaries (#16–#23) are recovered in the register, while #13–#15 still require restoration. These historical transfers do **not** yet prove an end-to-end agent-originated governed workflow.
- Render reports the Full Orbit static demo and API as `live`. Public API health, demo-origin CORS preflight and demo HTTP checks passed in GitHub Actions; a clean authenticated judge walkthrough remains to be witnessed.
- The demo reads `VITE_AION_X_API_BASE_URL` at build time and falls back to `http://localhost:3000/v1` when it is absent. After deploying this change, verify the deployed page's API base URL and exact-origin CORS configuration; a source build does not prove the hosted deployment uses the backend.
- All 6 high-severity advisories in `apps/api` and both high-severity advisories in `apps/demo` are resolved via compatible npm overrides and committed lockfiles (`apps/api`: `0 vulnerabilities`; `apps/demo`: `0 high`, 2 moderate in `semver` via `@stellar/varial-sdk`).
- The live demo must be tested in a clean judge session and on supported desktop/mobile wallets (including WalletConnect return-to-app).
- Four independent reviewers are available for the project review. Their signed findings are not yet attached as GitHub review submissions; add the actual reports before treating independent review as complete.
- Customer validation/pilot evidence is not claimed.
- No Mainnet production capability, security certification or regulatory approval is claimed.

## 8. What judges should score

Please assess the publicly accessible source code, reproducible application behavior and independently verifiable Stellar Testnet evidence. Treat roadmap items as future work, not completed functionality. If a flow cannot be reproduced, mark it as not demonstrated.

## 9. Contact and submission

Use the public repository and DoraHacks submission as the canonical project references. For hackathon-wide questions, use the official Full Orbit Telegram group rather than relying on private messages from unknown accounts.
