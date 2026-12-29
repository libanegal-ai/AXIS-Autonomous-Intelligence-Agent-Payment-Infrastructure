# AION X API — Phase 1 Foundation

This directory contains the initial NestJS and Prisma foundation for the AION X Financial Core.

## Included

- NestJS API entry point and versioned `/v1/health` endpoint.
- Prisma/PostgreSQL schema for organisations, users, memberships, agents, agent permissions, wallet metadata, double-entry ledger records and audit events.
- Environment variable template.

## Local setup

1. Install Node.js 22 or later and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma format` and `npx prisma validate`.
5. Run `npx prisma generate`.
6. Create and review a migration before applying it: `npx prisma migrate dev --name financial_core_init`.
7. Start the API with `npm run start:dev`.

## Important implementation boundaries

- This is an initial code foundation, not a production payment service.
- Signup, password reset and self-service account provisioning are not included in this baseline. Create/manage test users and organizations through a controlled development setup.
- No wallet key generation, custody, signing or blockchain transaction execution is implemented.
- Ledger posting must be implemented transactionally. A journal may only be posted after server-side validation confirms total debits equal total credits for each asset; posted entries must be immutable and corrections must use reversals.
- Tenant scoping must be enforced in every service and query. Database row-level security is a defence-in-depth option, not a replacement for application authorization.
- Never commit real secrets, private keys, seed phrases or production database credentials.
