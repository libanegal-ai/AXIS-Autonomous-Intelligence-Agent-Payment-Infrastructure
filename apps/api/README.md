# AION X API — Identity and Wallet-Linking Foundation

NestJS + Prisma API foundation for AION X. This API currently provides account authentication/session management, organisation membership lookup, MFA management, audit events, and Stellar Testnet wallet identity linking.

## Implemented scope

- Versioned API under `/v1`, including health, authentication, organisation, audit and wallet-linking routes.
- PostgreSQL persistence through Prisma.
- Password authentication and opaque bearer sessions.
- PostgreSQL-backed login abuse throttling: 120 login requests per source IP per minute and 10 failed attempts per normalized account email per minute. Account throttling is temporary and resets after a successful login; no permanent account lockout is applied.
- MFA setup/confirmation, TOTP or one-time recovery-code reauthentication for MFA disable, and session revocation after MFA changes.
- Organisation-scoped access guard and audit event recording.
- Stellar Testnet SEP-53 wallet identity proof verification and wallet-link rate limiting.
- Exact-origin browser CORS allowlist (see below).

## Not implemented

This API does **not** currently provide payment authorization endpoints, a server-side spending-policy engine, an agent payment approval workflow, an isolated signing coordinator, autonomous agent transaction execution, payment broadcasting, or a payment reconciliation endpoint. Wallet identity linking proves control of an address; it does not grant spending authority. The demo's payment checks are browser-local and require a human wallet signature.

## Local setup

1. Install Node.js 22 or later and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Generate a 32-byte MFA encryption key with `openssl rand -base64 32`; store it securely in `MFA_ENCRYPTION_KEY`.
4. Set `CORS_ALLOWED_ORIGINS` to comma-separated exact browser origins. Local development defaults to `http://localhost:5173` and `http://127.0.0.1:5173` if omitted.
5. Run `npm install`, `npx prisma validate`, `npx prisma generate`, then apply reviewed migrations with `npx prisma migrate deploy`.
6. Run `npm run start:dev`.

## CORS deployment rules

- Production startup fails closed unless `CORS_ALLOWED_ORIGINS` is explicitly configured.
- Use exact HTTPS origins, including scheme and port where applicable; do not use wildcards.
- Browser requests from origins outside the allowlist receive no CORS permission.
- Requests without an `Origin` header remain usable by non-browser clients; CORS is not authentication or authorization.
- Browser methods currently allow GET, POST, DELETE and OPTIONS; DELETE is required for wallet-link revocation.

## Validation

- `npm run typecheck`
- `npm run test:identity`
- `npm run test:wallet-links:integration` (requires a disposable PostgreSQL test database)

## Security and release boundaries

- Never commit passwords, session tokens, MFA secrets, recovery codes, private keys, seed phrases or production database credentials.
- The API is not a production payment service. Production release remains blocked pending PostgreSQL endpoint integration coverage, login abuse throttling, live desktop/mobile wallet compatibility tests (including WalletConnect return-to-app), reproducible demo dependency lockfile/clean install, and an independent security review.
- Keep production database and production deployments untouched until all release gates are independently verified.
