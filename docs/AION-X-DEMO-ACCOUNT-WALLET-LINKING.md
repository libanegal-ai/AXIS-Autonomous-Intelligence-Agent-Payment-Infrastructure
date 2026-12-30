# AION X Demo Account ↔ Wallet Linking

Status: Proposed specification only. The account-linking feature is not yet implemented or security-certified.

## Goal
Bind an authenticated AION X demo account to a Stellar wallet without collecting, transmitting, or storing a secret key or recovery phrase.

## User flow
1. User signs in to the AION X demo account.
2. User selects **Connect Stellar Wallet**.
3. The client connects to a supported wallet provider and reads the public Stellar address and network.
4. The API creates a short-lived, single-use challenge bound to the authenticated user, organization, network, and address.
5. The wallet signs a domain-separated challenge message, not a payment transaction. Include a random nonce, audience, issued-at time, expiry, network, and account binding.
6. The API verifies the signature server-side, checks expiry and one-time nonce use, then records the verified association.
7. The UI displays address, network, verification state, and disconnect control.

## Security requirements
- Never request or persist a seed, private key, recovery phrase, or raw signing material.
- A public address or wallet connection alone is not proof of ownership.
- Bind challenges to the authenticated user and organization; enforce expiry, one-time use, replay prevention, and rate limits.
- Do not trust a client-supplied `verified: true` flag. Verify the signature server-side using a reviewed Stellar-compatible method.
- Keep wallet association separate from agent permissions and payment authorization. Linking must never grant spending authority.
- Enforce tenant isolation and explicit ownership/reassignment rules.
- Require re-authentication or fresh proof-of-control before changing or disconnecting a linked wallet.
- Record append-only audit events without secrets.

## Proposed records
`ConnectedWallet`: id, organizationId, userId, network, publicAddress, provider (informational), status (PENDING/VERIFIED/REVOKED), verifiedAt, createdAt, revokedAt.

`WalletLinkChallenge`: account binding, network, address, hashed nonce/challenge, expiry, consumedAt, and audit metadata. Never store signing secrets.

## Proposed API
- `POST /v1/wallet-links/challenges` — create a short-lived challenge.
- `POST /v1/wallet-links/verify` — verify signature and consume challenge atomically.
- `GET /v1/wallet-links` — list authorized wallet associations.
- `DELETE /v1/wallet-links/:id` — revoke association with required re-authentication/proof.

Every endpoint must enforce authentication, organization scoping, authorization, validation, rate limiting, and audit events.

## Acceptance tests
- Correct signature links only the expected address to the authenticated account.
- Wrong key, wrong network, altered/expired/replayed challenge, and cross-tenant challenge fail closed.
- Concurrent verification consumes a challenge at most once.
- Wallet linking does not create payment authorization or agent spending permissions.
- No secret key or recovery phrase appears in requests, logs, database, telemetry, or audit records.
- Revocation prevents future use by AION X policy checks.

## Demo limitation
The existing demo supports user-controlled signing of native XLM on Stellar Testnet. This document does not claim account-bound wallet linking is already implemented. Provider support for secure message signing must be validated; if unavailable, show the wallet as connected but unverified and do not treat it as account-bound.

## Release gate
Do not merge or enable the feature until implementation, server-side signature verification, tenant-isolation tests, replay/concurrency tests, audit read-back, and security review pass.
