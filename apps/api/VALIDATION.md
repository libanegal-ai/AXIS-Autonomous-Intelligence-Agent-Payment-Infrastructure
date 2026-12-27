# AION X API validation

This file documents the repeatable validation commands used for the Full Orbit candidate. Run all database-backed tests only against a disposable PostgreSQL database.

## Local validation

From the repository root:

```bash
cd apps/api
npm ci
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --exit-code
npm run build
npm run typecheck
npm run test:identity
npm run test:payments
npm run test:wallet-links:integration
```

Required environment for the isolated test database:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/aion_x_test?schema=public
NODE_ENV=test
MFA_ENCRYPTION_KEY=<base64-encoded-32-byte-test-key>
CORS_ALLOWED_ORIGINS=http://localhost:5173
WALLET_LINK_DOMAIN=localhost:5173
```

Do not use production data, the AXIS Battery database, or a shared staging database for destructive integration tests. Never commit real credentials or secrets.

## What CI verifies

The `AION X Validation` GitHub Actions workflow provisions an ephemeral PostgreSQL 16 service and:

1. Installs the locked API dependencies.
2. Validates the Prisma schema and generates Prisma Client.
3. Applies checked-in migrations to the isolated CI database.
4. Compares the migrated database schema with the Prisma data model.
5. Builds and type-checks the NestJS API.
6. Runs identity, wallet-link, payment, and agent-credential lifecycle unit/integration tests. The payment test glob includes `agent-credentials.postgres.integration.ts`, which exercises one-time credential issuance, organization/agent binding, rate limiting, revocation, audit integrity, and human-only payment approval.
7. Builds the isolated API Docker image.

A green workflow is evidence that these automated checks passed for that exact commit. It is not a substitute for live wallet compatibility testing, an independent security review, or production release approval.
