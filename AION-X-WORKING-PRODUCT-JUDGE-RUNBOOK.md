# AION X — Full Orbit Judge Runbook

**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure  
**Organisation:** Axis Ledger Lab Ltd  
**Network demonstrated:** Stellar Testnet  
**Hosting:** Render  
**Last updated:** 29 December 2026

## 1. Public project links

- **GitHub repository:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **Full Orbit Render demo:** https://aion-x-full-orbit.onrender.com
- **Render API health endpoint:** https://aion-x-api-knbr.onrender.com/v1/health
- **Stellar Testnet evidence:** [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md)
- **DoraHacks submission:** https://dorahacks.io/build/56947

The Full Orbit demo URL is recorded in PR #71, but the demo service ID in that PR could not be found in the currently connected Render workspace inventory; its present deployment status is therefore not independently confirmed here. The API service is deployed from `main`; it is not yet running the integration-branch governed-payment API. The API process has been observed starting successfully, but its connected Render PostgreSQL database is currently empty (no application tables). Therefore authenticated persistence, policy/approval persistence and audit endpoints are not yet judge-ready on the live API.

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

## 4. Transaction evidence

The project owner reports **twelve successful Stellar Testnet payments**. The current evidence document records **ten complete transaction hashes** and **two partial hashes**. Amounts and metadata are marked “Not recorded” wherever they were not supplied. These are owner-reported records; complete hashes still require independent Horizon checks.

Use [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md) to inspect all twelve records and open the available transaction-specific explorer links. Do not claim twelve independently verified transactions: rows 9 and 10 lack complete hashes, and the remaining explorer records must be checked individually.

A successful Testnet transfer proves a network transaction, not that the AION X agent-policy-approval workflow initiated it.

## 5. Local API quickstart

The API quickstart is documented at [docs/API-LOCAL-QUICKSTART.md](docs/API-LOCAL-QUICKSTART.md).

High-level steps:

1. Install Node.js 22 or newer, npm and PostgreSQL.
2. Change directory to `apps/api`.
3. Install dependencies with `npm install`.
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

- The live Render PostgreSQL resource is reachable by the configured inspection path, but the database currently has **zero application tables**. The API service is still deployed from `main`.
- PR #71 contains the governed-payment integration and is intentionally Draft. GitHub Actions run #649 passed on a clean disposable PostgreSQL 18 database using `prisma migrate deploy`, Prisma schema-drift comparison against `schema.prisma`, `prisma migrate status`, the governed-payment integration test and direct audit-trigger UPDATE/DELETE assertions. Full Orbit demo build CI run #46 also passed.
- A foundational baseline migration is now included before the AuthSession, MFA, audit-chain and policy/payment migrations. This validates a clean database migration path in CI, but does not authorize applying it to Render before independent review and backup/restore rehearsal.
- The audit-chain migration intentionally refuses to run when legacy AuditEvent rows exist. Preserve this safeguard; do not fabricate or discard audit history.
- All twelve payments are owner-reported; ten complete hashes and two partial hashes are currently recorded.
- Rows 9 and 10 need their complete 64-character hashes recovered; all available explorer records need independent checking.
- The live demo must be tested in a clean judge session and on supported desktop/mobile wallets.
- PostgreSQL CI currently covers governed-payment persistence, idempotency, distinct approver and service-level audit-chain verification, plus database append-only UPDATE/DELETE protection. Additional production backup/restore, challenge-consumption, audit-rollback and rate-limit evidence remains required.
- Desktop and mobile wallet compatibility, including WalletConnect return-to-app, must be documented with reproducible results.
- An independent security review remains a release gate.
- Customer validation/pilot evidence is not claimed.
- No Mainnet production capability, security certification or regulatory approval is claimed.

## 8. What judges should score

Please assess the publicly accessible source code, reproducible application behavior and independently verifiable Stellar Testnet evidence. Treat roadmap items as future work, not completed functionality. If a flow cannot be reproduced, mark it as not demonstrated.

## 9. Contact and submission

Use the public repository and DoraHacks submission as the canonical project references. For hackathon-wide questions, use the official Full Orbit Telegram group rather than relying on private messages from unknown accounts.
