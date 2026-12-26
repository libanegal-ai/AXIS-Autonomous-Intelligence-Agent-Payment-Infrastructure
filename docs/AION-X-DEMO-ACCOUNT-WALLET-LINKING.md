# AION X Demo Account ↔ Wallet Linking

Status: Proposed implementation specification — not yet implemented or security-certified.

## Objective

Bind an authenticated AION X demo account to a Stellar wallet address without collecting, storing, transmitting, or exposing the wallet secret key or recovery phrase.

## Required user flow

1. User signs in to an AION X demo account.
2. User chooses **Connect Stellar Wallet**.
3. The client connects to a supported wallet provider and reads the public Stellar address and network.
4. The server creates a short-lived, single-use wallet-link challenge bound to the authenticated user, organization, expected Stellar network, and wallet address.
5. The wallet signs a domain-separated challenge message. The challenge must include a random nonce, audience, issued-at time, expiry, network, and account binding. It must not be a payment transaction.
6. The server verifies the signature against the claimed public key using a reviewed Stellar-compatible verification method, checks nonce freshness and one-time use, then records the verified wallet association.
7. The UI displays the shortened public address, network, verification status, and a disconnect action.

## Security requirements

- Never request or persist a secret seed, private key, recovery phrase, or raw signing material.
- Never treat a pasted public address or a successful wallet connection alone as proof of ownership.
- Bind challenges to the authenticated user and organization; enforce expiry, one-time use, replay prevention, and rate limits.
- Verify the signature server-side. Do not trust a client-supplied `verified: true` flag.
- Store only the public address, network, provider metadata, verification timestamp, and audit references needed for the feature.
- Enforce uniqueness and tenant isolation according to product policy. A wallet must not silently move between accounts.
- Require re-authentication or a fresh proof-of-control before disconnecting or changing a primary wallet.
- Do not automatically grant an agent payment authority when a wallet is linked. Agent permissions and payment policies remain separate.
- Wallet linking is not custody, signing authorization, or a guarantee that the connected wallet can sign every transaction type.

## Suggested data model

A `ConnectedWallet` record should include:
- `id`, `organizationId`, `userId`
- `network` (initially Stellar Testnet for the demo)
- `publicAddress`
- `provider` (nullable, informational)
- `status` (PENDING, VERIFIED, REVOKED)
- `verifiedAt`, `createdAt`, `revokedAt`
- unique constraints for network/address and appropriate account ownership rules

A separate `WalletLinkChallenge` record should contain a hashed nonce/challenge, account binding, address, network, expiry, consumed timestamp, and audit metadata. Do not store reusable signing secrets.

## API contract (proposed)

- `POST /v1/wallet-links/challenges` — authenticated; creates a short-lived challenge for a selected network and public address.
- `POST /v1/wallet-links/verify` — authenticated; verifies the signed challenge and consumes it atomically.
- `GET /v1/wallet-links` — lists the caller's authorized wallet associations.
- `DELETE /v1/wallet-links/:id` — revokes an association after the required re-authentication/proof checks.

All endpoints must enforce organization scoping, authorization, validation, rate limiting, and append-only audit events.

## Acceptance tests

- Correct signature links the expected public address to the authenticated account.
- Wrong key, wrong network, altered message, expired challenge, replayed challenge, and cross-tenant challenge all fail closed.
- Concurrent verification consumes a challenge at most once.
- Linking never creates a payment authorization or grants agent spending permissions.
- No secret key or recovery phrase appears in API payloads, logs, database rows, telemetry, or audit events.
- Disconnect revokes the association and prevents future use by AION X policy checks.
- Tests cover provider rejection, user cancellation, network mismatch, and unavailable wallet provider.

## Demo scope and limitations

The existing Full Orbit demo is a user-controlled wallet signing flow for native XLM on Stellar Testnet. This specification does not claim that authenticated demo-account linking is implemented. Provider-specific message signing support must be verified before selecting the final challenge format. If a provider cannot safely sign an appropriate challenge, the demo must clearly label the wallet as connected but unverified and must not treat it as an account-bound wallet.

## Release gate

Do not merge or enable this feature until implementation, server-side signature verification, tenant-isolation tests, replay/concurrency tests, audit read-back, and a security review pass. Keep the existing demo wallet flow operational and separate from account linking until then.
