# AGENTS.md — AION X Judge & Automation Guide

**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure (`Axis Ledger Lab Ltd`)  
**Hackathon:** Stellar Hacks: Full Orbit 2026  
**Hosting decision:** Render is the sole supported hosting platform for this repository. Vercel is not an approved deployment target.

## Repository structure

- `apps/api/` — NestJS + Prisma + PostgreSQL backend.
- `apps/demo/` — Vite + TypeScript browser demo using Stellar SDK and Varial wallet SDK.
- `.github/workflows/` — CI checks and Render public-endpoint smoke tests.
- `docs/RENDER-HOSTING-DEPLOYMENT.md` — authoritative Render service and release record.
- `AION-X-TESTNET-EVIDENCE.md` — Stellar Testnet transaction evidence.

## Run the demo

```bash
cd apps/demo
npm ci
npm run dev
```

## Validate the API

Use a disposable PostgreSQL database. Never point local tests at the Render production database.

```bash
cd apps/api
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

## Render deployment

- **Demo:** https://aion-x-full-orbit-demo.onrender.com
- **API:** https://aion-x-api-knbr.onrender.com
- **API health:** https://aion-x-api-knbr.onrender.com/v1/health
- **Render deployment record:** [docs/RENDER-HOSTING-DEPLOYMENT.md](docs/RENDER-HOSTING-DEPLOYMENT.md)

Render service configuration, current deployed commits, environment-variable names and release gates must be checked against the Render dashboard before claiming a deployment is current. A successful build or HTTP health check is not proof of a complete governed payment journey.

## API environment variables

Configure secrets only in the Render API service environment or a trusted local secret store. Never commit actual values.

- `DATABASE_URL` — PostgreSQL connection string.
- `MFA_ENCRYPTION_KEY` — base64-encoded 32-byte encryption key.
- `CORS_ORIGINS` — exact comma-separated browser origins, including `https://aion-x-full-orbit-demo.onrender.com`.
- `WALLET_LINK_DOMAIN` — canonical frontend hostname only: `aion-x-full-orbit-demo.onrender.com`.
- `AION_X_BOOTSTRAP_SECRET` — optional one-time secret (minimum 32 characters); remove immediately after first-owner bootstrap.
- `PORT` — HTTP port; Render supplies this at runtime.

Do not print or paste secret values into issues, pull requests, chat, CI logs or documentation.

## Hosting and deployment guardrails

1. Render is the only supported host for the demo, API and database.
2. GitHub Actions may run tests and read-only Render smoke checks; they must not deploy this repository to Vercel.
3. Do not add `vercel.json`, `.vercel/project.json`, Vercel CLI deployment commands or Vercel deployment actions.
4. Do not remove or alter Render service configuration, database migrations, wallet signing boundaries or Stellar Testnet evidence as part of hosting cleanup.
5. Do not run destructive Prisma commands against shared or production databases.
6. Keep the API and demo deployment branches aligned with [docs/RENDER-HOSTING-DEPLOYMENT.md](docs/RENDER-HOSTING-DEPLOYMENT.md).

Vercel currently has historical Git-linked projects for this repository. Repository changes alone cannot disconnect those external Vercel project integrations. They must be disconnected or deleted in the Vercel dashboard by an account administrator; do not delete unrelated Vercel projects.

## Security and evidence boundaries

- Agents may create payment intents but must not approve, sign, broadcast, reconcile or access wallet keys.
- Human approval and wallet-owner signing remain separate authorization boundaries.
- Testnet transaction evidence does not prove autonomous agent execution or production readiness.
- Do not claim Mainnet support, customer validation, regulatory approval or independent security certification without corresponding evidence.
- Preserve the release gates documented in `docs/RENDER-HOSTING-DEPLOYMENT.md`.
