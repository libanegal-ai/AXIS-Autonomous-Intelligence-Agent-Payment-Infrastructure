# AION X — Wallet Identity Integration Status

**Status:** Proposed integration branch; not production-ready  
**Network:** Stellar Testnet only  
**Related PR:** #56 — Integrate non-custodial Stellar SEP-53 wallet linking

## Scope implemented in this branch

- Authenticated organization members can request a short-lived SEP-53 challenge for a Stellar Testnet public address.
- The challenge binds the proof to the configured domain, user, organization, network, address, nonce, issue time and expiry.
- The API verifies the SEP-53 signature against the claimed public key.
- A challenge can be consumed once; expiry and replay are checked against PostgreSQL state.
- Verified links can be listed and revoked by the same authenticated organization member.
- Challenge and verification attempts are rate-limited; wallet-link and audit writes share a database transaction.
- Browser CORS uses an explicit origin allowlist. Production requires configured origins and `WALLET_LINK_DOMAIN`.

## Security boundary

Wallet linking proves control of a public address. It does not approve a payment, grant an agent additional authority, or authorize spending. It does not sign, broadcast or reconcile a Stellar transaction. Private keys and seed phrases must remain inside the user's wallet and must never be sent to AION X.

The payment engine remains responsible for policy evaluation and approval records. A future payment-signing flow must independently bind the approved PaymentIntent to the exact unsigned transaction, require the linked wallet owner to review and sign locally, validate the signed transaction against the approved intent before broadcast, reserve the exact transaction hash, and reconcile the result against Stellar Horizon.

## Required validation before merge or production

1. Exact-head GitHub Actions: Prisma generation and validation, ordered migration deployment on isolated PostgreSQL 16, API typecheck, unit tests, and real HTTP/PostgreSQL wallet-link integration tests.
2. Live desktop and iPhone WalletConnect compatibility tests using Stellar Testnet.
3. Negative tests for wrong signer, replay, expiry, cross-organization access, rate limits, concurrent consumption, and audit-write rollback.
4. Independent security review of challenge construction, SEP-53 verification, auth/session handling, CORS, rate limits, and database transactions.
5. Review the full migration history and package dependency audit on the exact merge candidate.

A successful wallet-link test is not evidence of governed payment execution. Production remains NO-GO until all payment-engine and release gates are separately satisfied.
