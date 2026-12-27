# AION X Payment Core — implementation and release gates

## Implemented in this draft

The API module is registered at \`/v1/payments\` and uses the existing authenticated organization context and role guard.

- \`POST /policies\` and \`GET /policies\`: OWNER/ADMIN policy management; native XLM on Stellar Testnet only; exact decimal caps; 1–5 distinct human approvals.
- \`POST /intents\` and \`GET /intents\`: OPERATOR-level payment requests; active-agent association is checked; 15-minute expiry; organization-scoped idempotency; daily reservation includes pending, approved, submitted and confirmed intents.
- \`POST /intents/:id/approvals\`: requester self-approval is prohibited; only OWNER/ADMIN/OPERATOR can approve or reject; threshold is enforced.
- \`POST /intents/:id/submission\`: records a transaction hash and source address only after checking that the submitting user has a verified linked Testnet wallet. It does not sign or broadcast.
- \`POST /intents/:id/reconcile\`: reads the transaction and operations independently from Stellar Testnet Horizon; checks success, source, exactly one native-XLM payment operation, destination, amount and memo before confirmation. A mismatch is marked FAILED.
- State changes are written to the existing append-only organization audit chain.

## Security model and hard boundaries

AION X is non-custodial. An agent can request a payment, but cannot hold a private key, sign a transaction, bypass human approval, or mark a payment confirmed. Approval authorizes a human to use their wallet; it does not execute a transfer. The API currently supports native XLM on Testnet only. Issued assets, Stellar Public Network, automatic signing, autonomous broadcasting, ledger journal posting, and unattended reconciliation are not enabled.

The payment policy is deny-by-default. Payment requests are immutable in their material fields; a changed amount, asset, network, destination or memo requires a new idempotency key and new approval. No client-supplied success flag is trusted.

## Payment request lifecycle

\`PENDING_APPROVAL → APPROVED → SUBMITTED → CONFIRMED\`

Terminal alternatives: \`REJECTED\`, \`FAILED\`, \`EXPIRED\`.

## Persistence

Migration \`20261227020000_payment_governance_core\` adds organization-scoped policy, payment intent, distinct human approval, and execution/reconciliation records. Migration \`20261227021000_payment_execution_source\` records the verified wallet source address. Amounts use PostgreSQL NUMERIC(36,18), never JavaScript floating-point arithmetic.

## Required validation

- Run Prisma format/validate/generate, API typecheck/build, and automated tests in GitHub Actions on this PR head.
- Add isolated PostgreSQL integration tests for policy caps under concurrent requests, idempotency collisions, approval thresholds, organization isolation, replay, and transaction reconciliation.
- Real desktop and iPhone WalletConnect matrix: connect, disconnect, deep-link return-to-app, SEP-53 sign/verify, transaction preview, reject, approve, submit and app-resume; capture sanitized device/app/browser/network evidence.
- Independent security review by a reviewer other than the implementer; include threat model, authorization/IDOR, replay/idempotency, session/MFA, policy bypass, key handling, dependency and infrastructure review; track findings and retest.
- Dedicated isolated staging API and PostgreSQL. Never point staging at production.
- Stellar Testnet end-to-end verification using disposable test accounts and no real funds.

## Release status

This PR remains Draft and unmerged. GitHub Actions passing proves only the checks executed in that workflow. It is not proof of real-device behavior, independent assurance, Mainnet readiness, or production safety. No production deployment, production migration, custody, autonomous signing, or Mainnet transaction is authorized.
