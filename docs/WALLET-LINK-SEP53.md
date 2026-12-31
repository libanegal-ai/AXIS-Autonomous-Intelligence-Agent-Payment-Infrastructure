# AION X — Stellar Wallet Ownership Linking (SEP-53)

Status: backend lifecycle and Varial demo integration implemented; API PostgreSQL/security CI and demo build passed. Live-device checks and Render deployment remain pending. Stellar Testnet only.

## Trust boundary

Wallet linking proves possession/control of the Ed25519 key for a submitted Stellar G-address. It does not send XLM, create a Stellar transaction, expose a secret key, approve a payment, or grant an agent signing authority.

SEP-53 signs the exact human-readable challenge message using the standard `Stellar Signed Message:\n` prefix, SHA-256 digest and Ed25519 signature. The message binds:
- canonical AION X frontend hostname;
- user and organization IDs;
- Stellar Testnet network;
- requested G-address;
- random 256-bit nonce;
- issue and expiry timestamps;
- explicit proof-of-wallet purpose.

Challenges expire after five minutes, are bound to the initiating user and organization, and can be consumed once only. Signature verification occurs before consumption. Challenge consumption, connected-wallet creation/update and the append-only audit event are committed in one serializable PostgreSQL transaction. Concurrent replay attempts cannot create duplicate links.

A verified address is recorded as a non-custodial connected wallet. No key material is stored. The link can be revoked by its owner.

## API

All routes require a valid human session and organization membership. Send `Authorization: Bearer <session>` and `X-Organization-Id: <organization UUID>`.

### 1. Create a challenge

`POST /v1/wallet-links/challenges`

Body:

```json
{
  "address": "<Stellar G-address>",
  "label": "Primary Stellar Wallet",
  "network": "stellar-testnet"
}
```

Response includes `challengeId`, exact `message`, `network`, `address`, `label`, and `expiresAt`. Display the returned message exactly as supplied; do not reconstruct or alter it.

### 2. Sign in the wallet

The Full Orbit demo calls Varial SDK `signMessage(message, { networkPassphrase, address })`. Require the wallet-reported signer address to exactly match the connected address.

The signature is a base64-encoded 64-byte Ed25519 signature.

### 3. Verify and link

`POST /v1/wallet-links/verify`

Body:

```json
{
  "message": "<exact message returned by challenge creation>",
  "signature": "<base64 SEP-53 signature>"
}
```

The server hashes the exact message to locate its challenge, verifies the message belongs to the same user and organization, checks its domain, expiry and unused state, and validates the signature against the challenge's public address. It rejects malformed signatures, expired or reused challenges, cross-user/organization challenges, altered messages, and duplicate address links.

### 4. List and revoke

- `GET /v1/wallet-links` — list the current user's verified wallet links in the selected organization.
- `DELETE /v1/wallet-links/:id` — revoke one of the current user's wallet links.

## Configuration

Set API environment variable `WALLET_LINK_DOMAIN` to the exact canonical frontend hostname, optionally with port, but **without** scheme or path. Example local value: `localhost:5173`.

In production:
- `WALLET_LINK_DOMAIN` is mandatory;
- the hostname must be canonical and cannot be localhost;
- the exact HTTPS origin `https://<WALLET_LINK_DOMAIN>` must also appear in `CORS_ORIGINS`;
- missing or invalid configuration fails closed.

Outside production, the service defaults to `localhost:5173` when no explicit domain is set. The local CORS default is `http://localhost:5173`.

## Rate limits and persistence

Challenge creation is limited to five requests per minute per user and organization; verification is limited to ten per minute. Counters are stored in PostgreSQL's `wallet_link_rate_limits` table and updated atomically, so enforcement is shared across API instances. Old rate-limit windows are pruned during new requests.

## Security and release limitations

- Current supported network is Stellar Testnet only.
- SEP-53 proves possession of the signing key for the G-address. It does not prove that this key alone satisfies a multi-signature account's threshold or that the signer controls every account operation.
- The demo uses Varial SDK message signing, but desktop and iPhone/mobile-wallet compatibility, including return-to-app behavior, still require witnessed device testing.
- Wallet linking is not payment approval. Human approval, wallet-owner transaction signing, Stellar broadcast and Horizon reconciliation remain distinct controls.
- The connected-wallet registry is a user-owned link record; it does not grant an AI agent permission to sign or broadcast payments.
- A verified link is rechecked before payment-intent idempotency reuse, distinct human approval and final reconciliation. Revocation blocks these subsequent stages; an already executed payment remains recorded as executed.


## CI evidence — 31 December 2026

- API checks: [GitHub Actions 52991756977](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991756977) — PASS. Includes Prisma generation, TypeScript typecheck, identity and wallet-link unit tests, PostgreSQL 18 migration/schema parity, SEP-53 challenge verification, concurrent replay protection, atomic audit rollback, and append-only audit trigger.
- Demo build: [GitHub Actions 52991737671](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52991737671) — PASS. Varial SEP-53 message-signing UI type-checks and builds.
- The API and demo changes are not yet confirmed deployed together on Render. Production `WALLET_LINK_DOMAIN` and exact `CORS_ORIGINS` alignment remain required before the hosted challenge flow can work.
