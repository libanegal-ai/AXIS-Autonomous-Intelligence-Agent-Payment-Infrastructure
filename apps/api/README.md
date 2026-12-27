# AION X API — Identity, Wallet Linking and Governed Payments

NestJS + Prisma API for the AION X Stellar Testnet candidate. PostgreSQL is the system of record. The API separates human sessions, scoped agent credentials, organization payment policy, human approvals and wallet-owner signing.

## Implemented API capabilities

- Password authentication, opaque bearer sessions, organization membership and MFA.
- Organization-scoped access control and append-only audit-chain evidence.
- Stellar Testnet SEP-53 wallet identity challenge and verified wallet linking.
- Organization XLM payment policies: per-transaction cap, daily cap and required approval count.
- Payment intents with expiry, idempotency and daily-limit reservation.
- Distinct human approval; the requester cannot approve their own intent.
- Wallet-owner submission reservation, transaction-hash binding and independent Stellar Horizon reconciliation.
- Organization/agent-bound payment credentials: one-time token display, SHA-256-only token persistence, fixed least-privilege scope, expiry (1–90 days), revocation and PostgreSQL-backed rate limiting (60 requests/minute per credential).
- Agent-originated payment-intent creation through a separate bearer credential guard. The credential is bound to one organization and one agent; the sponsor's active OWNER/ADMIN membership and agent status are revalidated on each authenticated request.

## Agent credential API

All paths below are relative to the versioned API base, normally `/v1`.

### Issue a credential

Human OWNER/ADMIN session required:

```http
POST /agents/{agentId}/credentials
Authorization: Bearer <human-session>
X-Organization-Id: <organization-uuid>
Content-Type: application/json

{
  "label": "procurement-agent",
  "expiresInDays": 30
}
```

The response includes the bearer token once. Store it in a trusted secret manager; it cannot be recovered from the API. Never put it in browser code, source control, prompts, screenshots or logs.

### List or revoke credentials

```http
GET /agents/{agentId}/credentials
Authorization: Bearer <human-session>
X-Organization-Id: <organization-uuid>

DELETE /agents/{agentId}/credentials/{credentialId}
Authorization: Bearer <human-session>
X-Organization-Id: <organization-uuid>
```

Listing returns metadata only; it never returns the token.

### Agent creates a payment intent

The agent runtime uses the agent token, not a human session:

```http
POST /agent-runtime/agents/{agentId}/payment-intents
Authorization: Bearer <agent-token>
X-Organization-Id: <organization-uuid>
Content-Type: application/json

{
  "assetCode": "XLM",
  "amount": "1",
  "destination": "<stellar-testnet-public-key>",
  "idempotencyKey": "<unique-request-id>",
  "memo": "optional reference"
}
```

The endpoint creates an intent attributed to the credential-bound agent and sponsoring human. Existing organization policy, expiry, idempotency and approval rules apply. A separate authorized human must approve the intent. The agent token cannot approve, link wallets, reserve a transaction hash, sign, broadcast, reconcile or access wallet keys.

## End-to-end payment boundary

1. An authenticated OWNER/ADMIN configures the organization's XLM policy.
2. A scoped agent credential creates an intent, or a human operator creates one through the human route.
3. The API validates the organization, agent, sponsor, policy, amount, destination, expiry and idempotency.
4. A different authorized human records the required approval(s).
5. The linked wallet owner explicitly reviews and signs the exact transaction locally.
6. The API records and locks the transaction hash before broadcast.
7. The API independently reconciles the exact transaction and payment operation against Stellar Testnet Horizon.

An agent intent is not a payment. Agent credentials are not signing credentials and do not grant custody or autonomous spend authority.

## Local setup

1. Use Node.js 22 or later and a dedicated disposable PostgreSQL database for AION X.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Generate a 32-byte MFA encryption key with `openssl rand -base64 32`; store it securely in `MFA_ENCRYPTION_KEY`.
4. Set `CORS_ALLOWED_ORIGINS` to exact browser origins.
5. Run:

```bash
npm ci
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run build
npm run typecheck
npm run test:identity
npm run test:payments
npm run test:wallet-links:integration
npm run start:dev
```

The agent credential PostgreSQL integration suite is included in the payment integration test glob and requires the disposable CI/test database. Never point local tests at production or the AXIS Battery database.

## CORS deployment rules

- Production startup fails closed unless `CORS_ALLOWED_ORIGINS` is explicitly configured.
- Use exact HTTPS origins; do not use wildcards.
- Requests without an `Origin` header remain usable by non-browser clients; CORS is not authentication or authorization.

## Validation and limitations

- Exact-SHA GitHub Actions validation is required for each candidate commit.
- The browser demo remains operator-triggered. Agent credential issuance and agent-originated intent creation are currently API capabilities; a complete agent management/runtime workflow is not yet exposed in the demo UI.
- Desktop/mobile wallet compatibility, including WalletConnect return-to-app, requires real-device testing.
- Independent security review is a separate release gate.
- This candidate is Stellar Testnet only. It is not a production payment service, custody service, Mainnet release, security certification or regulatory approval.

## Security rules

Never commit passwords, session tokens, agent tokens, MFA secrets, recovery codes, private keys, seed phrases or production database credentials. Use TLS for remote API access, least-privilege secret storage and explicit human wallet-owner signing. Revoke credentials immediately when an agent or sponsor should lose access.
