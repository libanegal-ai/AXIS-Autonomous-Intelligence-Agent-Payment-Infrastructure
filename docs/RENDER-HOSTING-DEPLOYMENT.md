# AION X — Render Hosting & Deployment Record

**Date:** 29 December 2026  
**Status:** API and Full Orbit demo are both reported live on Render. The API deployed commit `12565bfb6c859cbd3ba669c1956e1ae955d2d3a6` at `2026-12-29T19:57:21Z`; all 7 Prisma migrations applied successfully and PostgreSQL now has 17 application tables. Browser-level judge walkthrough and complete witnessed agent-to-Horizon workflow remain release gates.

## Hosting decision

Render is the selected hosting platform for AION X. Vercel is not part of the intended hosting architecture. Do not create or use Vercel deployments for this project.

## Current connected Render workspace

The current connected workspace is `Cali's workspace` (`tea-dcptj93rjlhs738n8bb0`). Its service inventory was checked with previews included and returned one web service:

| Resource | Type | ID | Branch / root | Current status |
|---|---|---|---|---|
| `aion-x-api` | Web service | `srv-dcptlj59fdbs73csum1g` | `main` / `apps/api` | Live; deploy `dep-dcq10r08v5cc73fi3m70` (commit `12565bfb`) |
| `aion-x-postgres` | PostgreSQL 18 | `dpg-dcptmevb9u1s738l2ig0-a` | Database `aion_x_postgres` | Available; 7/7 migrations applied; 17 application tables; 0 incomplete migrations |
| `aion-x-full-orbit-demo` | Static site | `srv-dcq0u4ijnfac73drpkeg` | `submission/full-orbit-final-ready` / `apps/demo` | Render deploy `live` at `2026-12-29T19:51:00Z` (commit `8c7a36d`) |

Earlier records contain other Render demo service IDs and URLs. Those records may refer to a different workspace or previous account state; do not treat them as currently available until they appear in the connected workspace and are inspected again.

## API deployment configuration observed

- Public URL: https://aion-x-api-knbr.onrender.com
- Dashboard: https://dashboard.render.com/web/srv-dcptlj59fdbs73csum1g
- Runtime: Node.js / NestJS
- Region: Frankfurt
- Plan: Free
- Repository: `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`
- Branch: `main`
- Root directory: `apps/api`
- Build command: `npm install --include=dev && npx prisma generate && npm run build`
- Start command: `npm start`
- Health-check path: `/v1/health`
- Start command: `npm start` → `prisma migrate deploy && node dist/main.js`.
- Render deploy: `dep-dcq10r08v5cc73fi3m70`, commit `12565bfb6c859cbd3ba669c1956e1ae955d2d3a6`, status `live` at `2026-12-29T19:57:21Z`.
- Latest logs show all seven migrations successfully applied, then `Nest application successfully started` and registration of authentication, organization, audit, financial-policy and payment-authorization routes.

The API service is on `main` and now runs the merged governed-payment implementation. Its process startup and route registration are confirmed in Render logs.

## PostgreSQL resource observed

- Dashboard: https://dashboard.render.com/d/dpg-dcptmevb9u1s738l2ig0-a
- Resource ID: `dpg-dcptmevb9u1s738l2ig0-a`
- Database: `aion_x_postgres`
- Engine: PostgreSQL 18.7
- Region: Frankfurt
- Plan: Free
- Status: Available
- SQL inspection connection: successful
- Application tables: **17**
- Prisma migration history: **7 applied / 7 total; 0 incomplete; 0 rolled back**.
- The migration history is verified directly in `_prisma_migrations`.

The allowlist contains the existing user source and the three required Render inspection egress IPs. Credentials and connection strings are intentionally not recorded here.

## CI migration evidence

GitHub Actions run #648 passed on a clean disposable PostgreSQL 18 database:

- `prisma migrate deploy` — passed
- `prisma migrate status` — up to date
- Prisma shadow-database drift comparison against `schema.prisma` — passed
- Governed-payment PostgreSQL integration test — passed
- Database audit append-only trigger test — passed

The same seven-migration chain was subsequently applied successfully to the Render database by the API's startup command. Direct SQL inspection confirmed 17 application tables and no incomplete migrations. This verifies schema creation and migration application; it does not prove every authenticated application workflow or financial release gate.

## Demo and public endpoint verification

- The new Full Orbit demo URL is https://aion-x-full-orbit-demo.onrender.com; service `srv-dcq0u4ijnfac73drpkeg` was created from PR #72's submission branch and its first deploy is reported `live`.
- The earlier demo URL https://aion-x-demo.onrender.com is not confirmed against the current workspace.
- Direct public fetch attempts for the new demo and API health endpoint were unavailable through the current verification channel. Render reports both services `live`; the clean browser-level judge walkthrough remains to be witnessed.
- A Render `live` state or successful process startup is not an end-to-end acceptance test.

Render confirms both deploys are live. Do not claim a complete working judge flow until a clean browser walkthrough and witnessed end-to-end agent-to-Horizon transaction are verified.

## Remaining release gates

1. Attach the four independent reviewers' findings to the GitHub release record; their completion was confirmed by the owner in chat, but no GitHub review submissions are attached to PR #72.
2. Perform a browser-level smoke test of the Full Orbit demo and API health endpoint from a clean judge session.
3. Create a dedicated test organization/user/active agent, then verify authenticated persistence, distinct approval and audit endpoints against the live API.
4. Witness one complete agent-intent → policy → distinct human approval → wallet-owner signing → Stellar Testnet → Horizon verification → API reconciliation transaction.
5. Complete desktop/mobile wallet compatibility, including mobile return-to-app, and gather customer/pilot evidence.
6. Keep production/Mainnet use gated on documented independent security review and legal/operational validation.

Until these gates pass, describe AION X as a hosted Testnet development/demo project with CI-validated migrations, not a production-ready financial service.

## Operational safety

- Never publish deploy-hook URLs, API keys, environment-variable values, database credentials, wallet seeds, recovery codes or signing secrets.
- Never use `prisma db push --accept-data-loss` against the Render database.
- Never change the database allowlist to `0.0.0.0/0`.
- Never deploy an unreviewed integration branch to the live API.
- Preserve the audit-chain migration guard. If legacy AuditEvent rows are found, stop and design a separately reviewed deterministic backfill.


## SEP-53 wallet-link deployment configuration — 31 December 2026

The API now contains a SEP-53 wallet ownership challenge flow, a PostgreSQL-backed shared rate limiter, a connected-wallet registry and a policy gate that rejects Testnet payment authorizations from wallets that are not verified and linked to the organization.

Before enabling this flow on Render, configure the API service environment:

- `WALLET_LINK_DOMAIN=aion-x-full-orbit-demo.onrender.com` (hostname only; no scheme or path).
- `CORS_ORIGINS` must include the exact browser origin `https://aion-x-full-orbit-demo.onrender.com`.
- Keep the existing `DATABASE_URL`, release and other service variables unchanged.

The application fails closed if production `WALLET_LINK_DOMAIN` is absent, malformed, localhost, or not allowlisted by `CORS_ORIGINS`.

**Deployment evidence boundary:** the latest previously confirmed live API commit remains `d23fe396bab222d4f932579a30125fd475f1965b`, and the latest previously confirmed live demo commit remains `47df56c55d81e81a630eff7eeb3bea2832b55454`. The new GitHub CI runs validate source changes but do not prove those commits are live on Render. No Render environment values were changed as part of this code work. Recheck the actual deploy records after CI and configuration are complete.

Mobile wallet signing and return-to-app compatibility still require witnessed iPhone/desktop tests. SEP-53 proves key possession for the public key; it does not establish a Stellar multisignature account threshold.
