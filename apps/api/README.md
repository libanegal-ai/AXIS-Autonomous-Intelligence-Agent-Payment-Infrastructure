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


## Agent credentials and payment intents

Agent credentials are scoped to one operation: creating a payment intent. They do not authenticate as a human user and cannot approve, link wallets, sign, submit, reconcile or access wallet keys.

### Credential lifecycle

- An organization ADMIN may issue a credential only while its agent is ACTIVE.
- Issue with `POST /organizations/current/agents/:agentId/credentials` and a body such as `{"name":"Procurement runtime","expiresInDays":30}`.
- Expiry must be an integer from 1 through 90 days.
- The raw bearer token is returned once. Store it in the agent runtime's secret manager; the API stores only its SHA-256 hash.
- List safe credential metadata with `GET /organizations/current/agents/:agentId/credentials`.
- Revoke with `POST /organizations/current/agents/:agentId/credentials/:credentialId/revoke`.
- Pausing or revoking an agent revokes all of its active credentials.
- Each credential is limited to 60 requests per rolling minute across API instances.

### Agent payment-intent endpoint

Use `POST /v1/agent/payment-intents` with `Authorization: Bearer <agent-token>`.

Example request:

```json
{
  "idempotencyKey": "procurement-run-000001",
  "amount": "2",
  "assetCode": "XLM",
  "network": "stellar-testnet",
  "recipient": "G...",
  "sourceAddress": "G..."
}
```

The endpoint accepts native XLM on Stellar Testnet only. The agent identity is taken from the credential; callers cannot select another agent or organization in the request body. Policy limits, recipient/network allowlists, emergency freeze, idempotency and expiry are enforced by the existing financial-policy service. The payment request records the agent and the exact originating credential. The credential issuer is barred from approving or rejecting payment intents created by that credential; a different authorized human must make the decision through the separate user-authenticated API. The append-only audit event records the agent as requester.

Never log or commit the raw credential. If it is exposed, revoke it and issue a replacement.


## Wallet-signed Stellar Testnet execution

An authorized payment can be executed through the authenticated human API route:

`POST /organizations/current/payment-authorizations/:id/execute`

Request body:

```json
{
  "signedEnvelopeXdr": "AAAA..."
}
```

The API accepts only a wallet-signed Stellar Testnet envelope matching the persisted authorization: source wallet, recipient, native XLM amount, network, bounded transaction time, fee ceiling, sequence and valid source signature. Fee-bump envelopes, memos, additional operations, substituted operation sources and mismatched payment fields are rejected.

The API submits only the already-signed envelope to Stellar Testnet Horizon and then independently reconciles the resulting transaction and payment operation. The API has no wallet signing key and never signs. If Horizon submission succeeds but reconciliation is pending, the API returns the transaction hash and requires evidence-backed retry/reconciliation; callers must not create a second payment. The browser wallet remains the only signing authority.


### Execution reservation and retry safety

- Before any Horizon submission, the API atomically changes an authorization from `AUTHORIZED` to `EXECUTING` and reserves the exact verified Stellar transaction hash.
- Concurrent requests cannot reserve a different transaction for the same authorization. An `EXECUTING` authorization accepts retries only for the same transaction hash.
- An uncertain Horizon response never releases the reservation. Reconcile the reserved hash or retry the identical signed envelope; never construct a replacement payment.
- Horizon reconciliation remains available after the authorization expiry only for the previously reserved hash. An unreserved `AUTHORIZED` request still expires normally.
- `EXECUTING` amounts remain included in daily and monthly spending-limit calculations until independently reconciled.

### MFA deployment secret

The API requires `MFA_ENCRYPTION_KEY` for MFA enrollment and TOTP operations. It must be a base64-encoded 32-byte key, stored only as a protected environment secret (never in Git). Generate a key for a new deployment with `openssl rand -base64 32` and configure it in the Render API service environment before enabling MFA. If MFA secrets have already been encrypted, preserve the original key; replacing it without a planned re-encryption or recovery process makes existing MFA credentials unreadable.
