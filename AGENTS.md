# AGENTS.md — AION X Judge & Automation Guide

**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure (`Axis Ledger Lab Ltd`)  
**Hackathon:** Stellar Hacks: Full Orbit 2026 (`🟡 Medium — Agent Wallet with Real Limits` + `Wider reach: @stellar/varial-sdk 7.0.0`)  
**Note on naming:** *AION X* is developed by Axis Ledger Lab Ltd and is **not** the separate Stellar ecosystem DeFi protocol named `AXIS`.

## What this repository contains

- `apps/api/` — NestJS + Prisma + PostgreSQL backend implementing:
  - `src/identity/` — session auth, MFA (TOTP + encrypted secrets + recovery codes), RBAC (`OrganizationAccessGuard`), sliding-window `AuthRateLimiter`, append-only hash-chained `AuditService` (`recordInTransaction`).
  - `src/financial-policy/` — deterministic spending policy engine (per-tx/daily/monthly limits, allowlists, emergency freeze/unfreeze), sponsor non-self-approval, 7-decimal Stellar precision validation, and atomic Horizon Testnet reconciliation (`testnet-payment-reconciliation.service.ts`).
  - `src/wallet/` & `src/stellar/` — wallet boundary checks and Stellar Testnet SDK gateway (`@stellar/stellar-sdk` `17.5.0`).
  - `src/signing/` — fail-closed envelope binding, independent XDR verification (`stellar-xdr-verifier.ts`), and custody-adapter interface (no API-process private keys).
  - `prisma/` — schema and ordered PostgreSQL migrations including an append-only `AuditEvent` trigger.
- `apps/demo/` — Vite + TypeScript web interface using `@stellar/stellar-sdk` `17.5.0` and `@stellar/varial-sdk` `7.0.0`.
- `AION-X-TESTNET-EVIDENCE.md` — **12 / 12** Horizon-verified Stellar Testnet native XLM payments (**3,143.0000000 XLM** total, checked `2026-12-29T18:23:00Z`).
- `docs/DORAHACKS-SUBMISSION-COPY.md` — judge-facing copy matching the verified repository scope.

## How to run

### 1. Start the demo UI (one command after clone)

```bash
cd apps/demo && npm ci && npm run dev
```

No secrets are required for the demo UI. Optional env vars live in `apps/demo/.env.example` (if present) or defaults to the public API / local dev URL.

### 2. Validate, build, and test the API

```bash
cd apps/api && npm ci && DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma validate && DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public" npx prisma generate && npm run typecheck && npm run build && npm run test:identity && npm run test:policy && npm run test:wallet && npm run test:stellar && npm run test:signing && npm run test:xdr && npm run test:custody
```

To run the API locally against a **disposable** PostgreSQL database, copy `apps/api/.env.example` to `apps/api/.env`, set `DATABASE_URL`, generate a local `MFA_ENCRYPTION_KEY`, apply migrations only to that disposable database, and run `npm run start:dev`. Never commit `.env` or run migrations against an unverified shared/production database.

### Environment variables (no secrets)

- `DATABASE_URL` — disposable PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST:5432/aion_x?schema=public`)
- `MFA_ENCRYPTION_KEY` — 32-byte base64 key generated locally for encrypting TOTP secrets
- `CORS_ORIGINS` — comma-separated allowed origins (defaults to `http://localhost:5173`)
- `PORT` — HTTP port (defaults to `3000`)

## Verify on-chain Stellar Testnet evidence

All 12 full 64-character hashes are listed in `AION-X-TESTNET-EVIDENCE.md`. Example check:

```bash
curl -s https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be | jq '{hash, successful, ledger, source_account, created_at}'
```

## Live Render endpoints

Render deployment metadata checked `2026-12-31T19:37Z`: API and demo services both reported a latest deployment status of `live`. This is deployment-state evidence, not proof that the authenticated agent-to-Horizon workflow has completed.

- Full Orbit Demo: https://aion-x-full-orbit-demo.onrender.com
- API Health: https://aion-x-api-knbr.onrender.com/v1/health

## Honest scope & non-goals

- **Implemented & tested:** Identity/MFA/RBAC, rate limiting, atomic hash-chained audit trail, spending policy engine, distinct human approval, XDR verifier, custody-adapter boundary, 7-decimal Horizon reconciliation, Vite + Varial SDK demo UI, and 12/12 Horizon-verified Testnet transfers.
- **Not yet implemented / not claimed:** x402 or MPP live settlement, Soroban smart-account execution, USDC/Mainnet support, cross-chain treasury execution, customer/pilot traction, desktop/mobile WalletConnect compatibility matrix, witnessed single-intent agent-to-Horizon live video, or a signed independent security audit.
- **Current release gate:** First-owner bootstrap must be completed by the account owner, then a single authenticated agent intent must be witnessed through policy validation, distinct human approval, wallet-owner signing, Testnet execution, Horizon verification, reconciliation, and correlated audit evidence. Historical Testnet transfers do not substitute for this workflow proof.
- **Security boundary:** Agents never hold private keys and cannot approve, sign, broadcast, or reconcile their own requests.
