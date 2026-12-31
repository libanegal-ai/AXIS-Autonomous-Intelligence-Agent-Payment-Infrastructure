# AION X — Stellar Wallet Ownership Linking (SEP-53)

Status: backend implementation and demo integration added; CI verification pending. Stellar Testnet only.

## Trust boundary

Wallet linking proves that the signer controls the Ed25519 key for the submitted Stellar G-address. It does not send XLM, create a Stellar transaction, expose a secret key, approve a payment, or grant an agent signing authority.

SEP-53 signs the exact human-readable challenge message using the standard `Stellar Signed Message:\n` prefix, SHA-256 digest and Ed25519 signature. The challenge is bound to:
- canonical AION X frontend origin;
- organization ID;
- challenge UUID;
- requested Stellar G-address;
- `stellar-testnet` network;
- random 256-bit nonce;
- issue and expiry timestamps;
- explicit wallet-link action.

Challenges expire after five minutes, are bound to the initiating organization administrator, and can be consumed once only. Signature verification occurs before consumption. Challenge consumption, wallet creation and the append-only audit event are committed in one serializable PostgreSQL transaction. Concurrent replay attempts cannot create a second wallet.

The resulting wallet is recorded as `EXTERNAL`, `NON_CUSTODIAL`, `ACTIVE`. No key material is stored.

## API

All routes require a human session and an OWNER or ADMIN organization role. Send `Authorization: Bearer <session>` and `X-Organization-Id: <organization UUID>`.

### 1. Create a challenge

`POST /v1/organizations/current/wallet-link-challenges`

Body:

```json
{
  "address": "<Stellar G-address>",
  "label": "Primary Stellar Wallet",
  "network": "stellar-testnet"
}
```

Response includes `id`, `message`, `expiresAt`, `domain`, `signingStandard: SEP-53`, and signature encoding details. Display the returned message exactly as supplied; do not reconstruct or alter it.

### 2. Sign in the wallet

Use the wallet's SEP-53 message-signing method. The demo uses the Varial SDK `signMessage(message, { networkPassphrase, address })`. Require the wallet-reported signer address to exactly match the address in the challenge.

The signature is a base64-encoded 64-byte Ed25519 signature.

### 3. Verify and link

`POST /v1/organizations/current/wallet-link-challenges/:id/verify`

Body:

```json
{
  "signature": "<base64 SEP-53 signature>"
}
```

The server verifies the signature against the challenge's stored exact message and public address. It rejects malformed signatures, expired challenges, reused challenges, cross-organization challenges, challenges initiated by a different user, message-integrity mismatches, and duplicate wallet addresses.

### 4. List linked wallets

`GET /v1/organizations/current/wallets`

Returns wallet metadata only; no key material exists in the API database.

## Configuration

Set the API environment variable `WALLET_LINK_DOMAIN` to the exact canonical frontend origin, for example `https://your-demo.example`. In production:
- HTTPS is mandatory;
- no path, query, fragment, username or password is accepted;
- the exact origin must also appear in `CORS_ORIGINS`;
- missing or invalid configuration fails closed at challenge creation.

Outside production, the service defaults to `http://localhost:5173` when no explicit domain is set.

## Security and release limitations

- Current supported network is Stellar Testnet only.
- Challenge creation is limited to five requests per minute per organization user; verification to ten per minute. The existing limiter is process-local, so a shared atomic limiter is required before multi-instance scaling.
- SEP-53 proves possession/control of the signing key for the G-address. It does not establish that the key alone satisfies a multi-signature account's signing threshold or that the signer set controls every account operation.
- The live Render API must be configured with `WALLET_LINK_DOMAIN` and matching `CORS_ORIGINS` before the feature can run there. No Render environment values are changed by this code update.
- Desktop and iPhone/mobile-wallet signing, including return-to-app behavior, still require witnessed device testing.
- Wallet linking is not payment approval. Human approval, wallet-owner transaction signing, Stellar broadcast and Horizon reconciliation remain distinct controls.
