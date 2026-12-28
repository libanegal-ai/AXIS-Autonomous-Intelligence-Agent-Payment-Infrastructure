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
- The follow-on execution branch adds a wallet-bound signed-XDR validator, signature-reservation endpoint, and browser integration. The browser issues a short-lived scoped agent credential through the human ADMIN session, then sends the payment request through `/agent-runtime/payment-intents` using that agent credential. The API derives the organization and agent identity from the credential, records the agent as the request actor, and evaluates the enabled server-side policy. The browser then supports distinct OWNER approval, SEP-53 linked wallet signing, pre-broadcast hash reservation, exact signed-XDR broadcast and server-side Horizon reconciliation.

## Security boundary

Wallet linking proves control of a public address. It does not approve a payment, grant an agent additional authority, or authorize spending. It does not sign, broadcast or reconcile a Stellar transaction. Private keys and seed phrases must remain inside the user's wallet and must never be sent to AION X.

The payment engine remains responsible for policy evaluation and approval records. Agent credentials are restricted to `payments:intents:create`; they cannot configure policy, approve, sign, broadcast, reconcile or access wallet keys. The browser does not submit an agent ID to the agent-runtime endpoint; the API derives agent and organization identity from the credential. The human who issues a credential must hold ADMIN membership; the separate approval account must hold OWNER membership. The follow-on signature-reservation implementation validates a signed Stellar Testnet XDR against the PaymentIntent amount, native-XLM asset, recipient, source wallet, memo, network, fee ceiling and bounded time window. It cryptographically verifies the linked wallet signature and persists the exact transaction hash and signer identity in the `SIGNED` state before broadcast. The signed transaction time bound is persisted; if Horizon still cannot find the transaction after that bound expires, the intent is marked `EXPIRED` rather than holding a daily spend reservation indefinitely. The API does not sign or broadcast. A read-only Stellar Testnet Horizon reconciliation endpoint is also implemented in the follow-on branch: it queries the reserved hash, checks the transaction source and exact payment operation, then records CONFIRMED only on a matching successful ledger record. A reserved hash alone is not proof of network submission or settlement.

## Required validation before merge or production

1. Exact-head GitHub Actions must pass: Prisma generation and validation, ordered migration deployment on PostgreSQL 16, API typecheck, unit tests, wallet-link HTTP/PostgreSQL integration tests, demo TypeScript/Vite build, and signed-XDR/reservation/reconciliation integration tests.
2. Complete live desktop and iPhone WalletConnect compatibility tests using Stellar Testnet.
3. Execute a complete governed payment on Stellar Testnet through the browser integration and preserve independent Horizon evidence for the exact reserved hash and payment operation.
4. Add/retain negative tests for wrong signer, replay, expiry, cross-organization access, rate limits, concurrent consumption, altered signed transaction, hash reuse, delayed Horizon operation indexing, and audit-write rollback.
5. Independent security review of challenge construction, SEP-53 verification, transaction-envelope validation, auth/session handling, CORS, rate limits, and database transactions.
6. Review the full migration history and package dependency audit on the exact merge candidate, and validate in isolated staging.

A successful wallet-link test is not evidence of governed payment execution. Production remains NO-GO until all payment-engine and release gates are separately satisfied.


## Agent credential issuer and approval separation

Agent-originated PaymentIntents persist the exact issuing `AgentCredential` reference. The credential's human issuer is therefore identifiable after request creation, even if the credential is later revoked. When an intent requires approval, the payment engine rejects approval by that credential issuer and requires a different OWNER in the same organization. This is enforced server-side in the approval transaction and covered by PostgreSQL integration tests; the browser UI is not the security boundary. Agent-originated intents without a persisted credential reference fail closed at approval. New credentials can be issued only to ACTIVE agents.
