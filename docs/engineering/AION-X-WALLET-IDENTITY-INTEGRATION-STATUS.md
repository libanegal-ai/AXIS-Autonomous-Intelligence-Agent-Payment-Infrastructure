# AION X — Wallet Identity Integration Status

**Status:** Proposed integration branch; not production-ready  
**Network:** Stellar Testnet only  
**Related PRs:** #56 — SEP-53 wallet identity; follow-on branch `build/aion-x-wallet-bound-signature-reservation` — signed transaction hash reservation

## Scope implemented in this branch

- Authenticated organization members can request a short-lived SEP-53 challenge for a Stellar Testnet public address.
- The challenge binds the proof to the configured domain, user, organization, network, address, nonce, issue time and expiry.
- The API verifies the SEP-53 signature against the claimed public key.
- A challenge can be consumed once; expiry and replay are checked against PostgreSQL state.
- Verified links can be listed and revoked by the same authenticated organization member.
- Challenge and verification attempts are rate-limited; wallet-link and audit writes share a database transaction.
- Browser CORS uses an explicit origin allowlist. Production requires configured origins and `WALLET_LINK_DOMAIN`.
- The follow-on execution branch adds a wallet-bound signed-XDR validator and an authenticated signature-reservation endpoint. It checks the signed transaction against the PaymentIntent, verifies the linked wallet signature, and persists the exact transaction hash with the `SIGNED` state before any client broadcast.

## Security boundary

Wallet linking proves control of a public address. It does not approve a payment, grant an agent additional authority, or authorize spending. It does not sign, broadcast or reconcile a Stellar transaction. Private keys and seed phrases must remain inside the user's wallet and must never be sent to AION X.

The payment engine remains responsible for policy evaluation and approval records. The follow-on signature-reservation implementation validates a signed Stellar Testnet XDR against the PaymentIntent amount, native-XLM asset, recipient, source wallet, memo, network, fee ceiling and bounded time window. It cryptographically verifies the linked wallet signature and persists the exact transaction hash and signer identity in the `SIGNED` state before broadcast. The signed transaction time bound is persisted; if Horizon still cannot find the transaction after that bound expires, the intent is marked `EXPIRED` rather than holding a daily spend reservation indefinitely. The API does not sign or broadcast. A read-only Stellar Testnet Horizon reconciliation endpoint is also implemented in the follow-on branch: it queries the reserved hash, checks the transaction source and exact payment operation, then records CONFIRMED only on a matching successful ledger record. A reserved hash alone is not proof of network submission or settlement.

## Required validation before merge or production

1. Exact-head GitHub Actions: Prisma generation and validation, ordered migration deployment on isolated PostgreSQL 16, API typecheck, unit tests, wallet-link HTTP/PostgreSQL integration tests, and signed-XDR validation/reservation integration tests.
2. Integrate the signature-reservation endpoint into the browser flow so it creates/loads a persisted PaymentIntent, obtains the local wallet signature, reserves the hash, and only then broadcasts the exact signed XDR.
3. Add independent Horizon reconciliation that checks the reserved hash and exact transaction/payment operation before marking a payment confirmed.
4. Live desktop and iPhone WalletConnect compatibility tests using Stellar Testnet.
5. Negative tests for wrong signer, replay, expiry, cross-organization access, rate limits, concurrent consumption, altered signed transaction, hash reuse, and audit-write rollback.
6. Independent security review of challenge construction, SEP-53 verification, transaction-envelope validation, auth/session handling, CORS, rate limits, and database transactions.
7. Review the full migration history and package dependency audit on the exact merge candidate.

A successful wallet-link test is not evidence of governed payment execution. Production remains NO-GO until all payment-engine and release gates are separately satisfied.
