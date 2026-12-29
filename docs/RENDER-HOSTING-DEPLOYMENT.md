# AION X — Render Hosting & Deployment Record

**Date:** 28 December 2026  
**Status:** Existing Render resources inspected; hosting provider selected as Render. This record does not claim that all production release gates are complete.

## Hosting decision

Render is the selected hosting platform for AION X. Vercel is not part of the intended hosting architecture. Existing Render services were discovered in the connected Render account workspace and are linked to this GitHub repository.

## Existing Render services

| Service | Type | Branch | Root directory | Current observed deploy | Public URL |
|---|---|---|---|---|---|
| `aion-x-api` | Web service | `main` | `apps/api` | Live; latest inspected deploy built from commit `eb3910a23ea1d0f1459553ffae3073e71bc25ae8` | https://aion-x-api-knbr.onrender.com |
| `aion-x-demo` | Static site | `feat/aion-x-walletconnect-mobile` | `apps/demo` | Live; latest inspected deploy built from commit `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` | https://aion-x-demo.onrender.com |
| `aion-x-demo-staging` | Static site | `integration/aion-x-walletconnect-mobile` | `apps/demo` | Existing staging service; auto-deploy disabled | https://aion-x-demo-staging.onrender.com |
| `aion-x-demo-free` | Static site | `feat/aion-x-module-dashboard-shell` | `apps/demo` | Live; auto-deploy disabled | https://aion-x-demo-free.onrender.com |

The workspace also contains other unrelated services; this document does not modify or claim ownership of their deployment configuration.

## Deployment configuration observed

### API

- Runtime: Node.js
- Region: Frankfurt
- Plan: Free
- Build command: `npm install --include=dev && npx prisma generate && npm run build`
- Start command: `npm start`
- HTTP health-check path: `/v1/health`
- Auto-deploy: enabled from `main`

### Demo

- Static build root: `apps/demo`
- Build command currently configured on the primary demo: `npm install && npm run build`
- Publish directory: `dist`
- Auto-deploy: enabled from the feature branch shown above

**Branch caution:** The live demo is linked to a feature branch, not `main`. Do not silently repoint it to `main` or a different branch until the wallet/mobile integration and release gates have been reviewed. The staging and free demo services are separate resources and are not interchangeable with the primary demo.

## Operational verification boundaries

- Render reported the API's most recent inspected deploy as `live`.
- Render reported the primary demo's most recent inspected deploy as `live`.
- The public endpoints could not be independently fetched through the available web verification channel during this update. A Render `live` status is not, by itself, an end-to-end application acceptance test.
- Historical API error logs include errors from earlier failed deployments on 26 December 2026. Those entries predate the latest inspected live deploy and must not be presented as current failures without a fresh time-bounded check.
- The API's current environment-variable names and secret values were not exported or changed in this documentation task.
- No database was created, migrated, reset, or modified.
- No production code, wallet authorization behavior, signing boundary, or DoraHacks submission was changed.

## Required release gates before production promotion

1. Run PostgreSQL-backed endpoint integration tests that verify persistence, challenge consumption, audit rollback and rate limiting.
2. Complete live desktop and mobile wallet compatibility tests, including WalletConnect mobile return-to-app.
3. Complete an independent security review.
4. Verify the public API health endpoint and demo behavior against the intended release commit.
5. Confirm the production branch and deployment source before changing auto-deploy settings.

Until these gates pass, the Render services should be described as existing hosted development/demo services, not as proof of production readiness.

## Render operations

- Workspace: Liban's workspace (Render account workspace returned by the connected account)
- Dashboard: https://dashboard.render.com
- API service: https://dashboard.render.com/web/srv-dcnkp6nlk1mc73cf03rg
- Primary demo: https://dashboard.render.com/static/srv-dcnlucivcj2c73e4o4m0
- Staging demo: https://dashboard.render.com/static/srv-dcokr36i0phs73bffnng
- Free demo: https://dashboard.render.com/static/srv-dcoog9vlk1mc73finq80

Do not publish deploy-hook URLs, API keys, environment-variable values, database credentials, or signing secrets.
