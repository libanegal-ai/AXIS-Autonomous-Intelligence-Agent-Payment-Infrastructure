# AION X — Render Hosting & Deployment Record

**Date:** 29 December 2026  
**Status:** Current connected Render workspace inspected. API service is live from `main`; PostgreSQL is available but empty; a new Full Orbit static demo service was created from the submission candidate branch and Render reports its deploy as live. This record does not claim production readiness.

## Hosting decision

Render is the selected hosting platform for AION X. Vercel is not part of the intended hosting architecture. Do not create or use Vercel deployments for this project.

## Current connected Render workspace

The current connected workspace is `Cali's workspace` (`tea-dcptj93rjlhs738n8bb0`). Its service inventory was checked with previews included and returned one web service:

| Resource | Type | ID | Branch / root | Current status |
|---|---|---|---|---|
| `aion-x-api` | Web service | `srv-dcptlj59fdbs73csum1g` | `main` / `apps/api` | Live; NestJS application startup observed |
| `aion-x-postgres` | PostgreSQL 18 | `dpg-dcptmevb9u1s738l2ig0-a` | Database `aion_x_postgres` | Available; empty schema (0 application tables) |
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
- Latest inspected logs show `Nest application successfully started` and registered authentication, organization and audit routes.

The API service remains on `main`. It is not yet running the governed-payment integration implementation in Draft PR #71.

## PostgreSQL resource observed

- Dashboard: https://dashboard.render.com/d/dpg-dcptmevb9u1s738l2ig0-a
- Resource ID: `dpg-dcptmevb9u1s738l2ig0-a`
- Database: `aion_x_postgres`
- Engine: PostgreSQL 18.7
- Region: Frankfurt
- Plan: Free
- Status: Available
- SQL inspection connection: successful
- Application tables: **0**
- No application migration has been applied to this live database.

The allowlist contains the existing user source and the three required Render inspection egress IPs. Credentials and connection strings are intentionally not recorded here.

## CI migration evidence

GitHub Actions run #648 passed on a clean disposable PostgreSQL 18 database:

- `prisma migrate deploy` — passed
- `prisma migrate status` — up to date
- Prisma shadow-database drift comparison against `schema.prisma` — passed
- Governed-payment PostgreSQL integration test — passed
- Database audit append-only trigger test — passed

This validates the checked-in migration chain on a disposable CI database. It does not mean the live Render database has been migrated. The live migration remains subject to independent review, backup/restore rehearsal where supported, and explicit release approval.

## Demo and public endpoint verification

- The new Full Orbit demo URL is https://aion-x-full-orbit-demo.onrender.com; service `srv-dcq0u4ijnfac73drpkeg` was created from PR #72's submission branch and its first deploy is reported `live`.
- The earlier demo URL https://aion-x-demo.onrender.com is not confirmed against the current workspace.
- Direct public fetch attempts for the new demo and API health endpoint were unavailable through the current verification channel. Render's `live` deploy status does not replace a browser-level smoke test.
- A Render `live` state or successful process startup is not an end-to-end acceptance test.

Do not claim the demo is live or fully working until its current service and a clean judge walkthrough are verified.

## Remaining release gates

1. Independent review of the baseline, tenant-scoped foreign keys and audit-chain migration.
2. Backup/restore rehearsal where supported, then explicit approval before applying migrations to the live Render database.
3. Apply the reviewed migration sequence to Render and verify tables, constraints, indexes and `_prisma_migrations`.
4. Deploy the approved governed-payment API commit and verify its health and authenticated persistence.
5. Verify the Full Orbit static demo service in the current workspace or recreate it from the reviewed branch and `apps/demo` configuration.
6. Complete live desktop/mobile wallet compatibility, wallet-owner signing, Stellar Testnet broadcast/reconciliation and clean judge walkthrough.
7. Complete independent security review before any production promotion.

Until these gates pass, describe AION X as a hosted Testnet development/demo project with CI-validated migrations, not a production-ready financial service.

## Operational safety

- Never publish deploy-hook URLs, API keys, environment-variable values, database credentials, wallet seeds, recovery codes or signing secrets.
- Never use `prisma db push --accept-data-loss` against the Render database.
- Never change the database allowlist to `0.0.0.0/0`.
- Never deploy an unreviewed integration branch to the live API.
- Preserve the audit-chain migration guard. If legacy AuditEvent rows are found, stop and design a separately reviewed deterministic backfill.
