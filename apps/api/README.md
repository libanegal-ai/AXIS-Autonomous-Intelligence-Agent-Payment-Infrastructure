# AION X API — Identity and Wallet-Linking Foundation

This NestJS + Prisma API branch currently provides an identity foundation and Stellar Testnet wallet ownership verification. It is an engineering prototype, not a production payment service.

## Implemented in this branch

- Versioned health endpoint.
- Account login and organization membership lookup.
- PostgreSQL-backed authentication sessions and MFA credential/recovery-code data structures.
- Organization-scoped wallet-link challenge creation, SEP-53 signature verification, wallet-link revocation, and audit events.
- One-time, expiring wallet-link challenges and PostgreSQL-backed rate limiting.

## Not implemented in this branch

- Payment authorization or spending-policy endpoints.
- Agent payment approval workflow or policy decision engine.
- Isolated signing coordinator, custodial signing, or autonomous agent transaction execution.
- Payment broadcast or verify-testnet payment-reconciliation endpoint.
- Production ledger posting or production payment operations.

The browser demo may use this API for account authentication and wallet identity linking. Its Testnet payment checks remain local to the browser and are not server-side authorization. A verified wallet link proves control of a public address; it does not grant permission to spend funds.

## Local setup

1. Use Node.js 22 or later and PostgreSQL.
2. Copy .env.example to .env and configure a disposable development database and required secrets.
3. Install dependencies with npm install.
4. Validate and generate Prisma Client: npx prisma validate && npx prisma generate.
5. Apply reviewed migrations to the disposable development database: npx prisma migrate deploy.
6. Start the API: npm run start:dev.

## Security boundaries

- Do not use production credentials or production databases for these tests.
- Never commit secrets, private keys, seed phrases, wallet recovery codes, or database credentials.
- Wallet identity verification is not spending authorization.
- Do not claim payment execution, custody, agent-originated signing, or production readiness from the implemented identity endpoints.
- Keep all blockchain testing on Stellar Testnet with test funds only.
