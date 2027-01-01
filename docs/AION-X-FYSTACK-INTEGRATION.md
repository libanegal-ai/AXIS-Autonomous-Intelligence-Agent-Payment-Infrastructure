# AION X — Fystack Wallet & Payment Integration

**Status:** Integration specification; implementation is not yet complete.
**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure
**Owner:** Axis Ledger Lab Ltd

## 1. Scope and architecture decision

Fystack is an additional custody and wallet provider for AION X. It does not replace AION X, its existing Stellar Testnet implementation, or its financial-policy and audit boundaries.

- **Existing Stellar path:** keep the current Stellar Testnet + native XLM + Varial wallet-owner signing and Horizon reconciliation flow unchanged.
- **Fystack path:** add a separate provider adapter for Fystack-managed wallets and supported networks, initially Bitcoin Testnet (BTC_TESTNET) in the Fystack Sandbox.
- **No implicit cross-chain execution:** a Stellar payment intent must never be routed to Fystack, and a Bitcoin intent must never be routed to the Stellar gateway.
- **No unsupported capability claims:** network and asset availability must be checked against Fystack's live Networks/Assets API and the selected environment before an operation is enabled.

Fystack's published network table lists Bitcoin mainnet (BTC_MAINNET) and testnet (BTC_TESTNET), while its current published list does not list Stellar. Therefore this integration is additive and Bitcoin-focused; it is not a replacement for AION X's Stellar functionality.

## 2. Official Fystack resources

- Documentation index: https://docs.fystack.io/llms.txt
- AI integration guide: https://docs.fystack.io/building-with-ai
- Quickstart: https://docs.fystack.io/quickstart
- Wallets: https://docs.fystack.io/wallets
- Networks: https://docs.fystack.io/networks
- SDKs: https://docs.fystack.io/sdks
- Policies: https://docs.fystack.io/policies
- Approval groups: https://docs.fystack.io/product/approval-group
- Webhooks: https://docs.fystack.io/webhooks
- Official agent skills: https://github.com/fystack/agent-skills

Install the official coding-agent skill in a developer checkout when the supported skill installer is available:

~~~bash
npx skills add fystack/agent-skills
~~~

Use the skill and current Fystack docs as the authority for SDK method signatures and API behavior; do not copy guessed endpoints or signing implementations into AION X.

## 3. Provider boundary

Implement a dedicated Fystack adapter behind an AION X provider interface. The adapter must:

1. Create/list wallets only within the configured Fystack workspace.
2. Request deposit addresses only for a verified supported network and asset.
3. Read balances and transaction status without exposing credentials to the browser or agent runtime.
4. Initiate withdrawals only after AION X authorization and Fystack policy/approval checks both pass.
5. Verify webhook signatures using the official SDK or documented verification method.
6. Process webhook events idempotently; persist provider event IDs and deduplicate retries.
7. Reconcile provider events against authoritative Fystack transaction/network data before marking a payment confirmed.
8. Preserve provider IDs, network code, asset ID, transaction hash, event timestamps and redacted evidence in the AION X audit trail.

The AION X agent credential remains intent-creation-only. It must never gain authority to approve, sign, broadcast, change Fystack policies, manage API keys, or bypass a human approval group.

## 4. Sandbox configuration

Server-side environment variables only:

| Variable | Purpose |
|---|---|
| FYSTACK_ENVIRONMENT | Must be sandbox until test evidence and release approval exist |
| FYSTACK_API_KEY | Sandbox API key |
| FYSTACK_API_SECRET | Sandbox HMAC secret, if using HMAC authentication |
| FYSTACK_WORKSPACE_ID | Fystack workspace identifier |
| FYSTACK_ALLOWED_NETWORKS | Initially allow only the verified Bitcoin testnet code |

Never commit credentials, paste them into chat, expose them to frontend bundles, or log request-signing headers. Prefer Ed25519 client-key authentication if enabled for the workspace and supported by the official SDK; store private signing material in an appropriate secret manager/KMS.

Production credentials and production endpoints must remain disabled until an explicit release decision.

## 5. Required governance

- Keep AION X's deterministic policy engine as an independent authorization layer.
- Require a distinct human approver wherever AION X policy requires it.
- Configure Fystack withdrawal policies and approval groups as a second, provider-side control.
- Do not allow the requester to self-approve where separation of duties is required.
- Bind approvals to the exact wallet, network, asset, destination, amount and transaction intent.
- Re-evaluate authorization if any bound field changes.
- Fail closed if Fystack policy status, approval status, webhook signature, or transaction verification is unavailable or ambiguous.
- Do not store private keys, seed phrases, MPC shares, or raw signing secrets in AION X.

## 6. Delivery phases and acceptance criteria

### Phase A — Read-only connectivity (Sandbox)
- Install and pin the official @fystack/sdk version after checking the current package release.
- Configure Sandbox credentials through server environment variables.
- Add a health/configuration check that never returns secrets.
- Retrieve supported networks and assets; confirm BTC_TESTNET is enabled.
- Test wallet listing and balance reads.

### Phase B — Wallet and deposit flow (Sandbox)
- Create a named test wallet using the documented wallet type.
- Obtain a Bitcoin Testnet deposit address.
- Receive a test deposit.
- Verify webhook signature and duplicate delivery handling.
- Confirm the deposit using provider/network evidence, not webhook arrival alone.

### Phase C — Governed withdrawals (Sandbox only)
- Create a withdrawal intent in AION X.
- Run AION X policy evaluation and reserve limits atomically.
- Require a distinct AION X human approval where policy requires it.
- Submit through Fystack only after provider-side policies and approval groups are satisfied.
- Reconcile the resulting transaction and release/finalize reservations correctly.
- Prove duplicate requests, retries, altered destinations, expired approvals and denied policies cannot move funds.

### Phase D — Release review
- Automated tests for adapter, signature verification, idempotency, policy binding, error handling and reconciliation.
- PostgreSQL integration tests for persistence and audit rollback behavior.
- Independent security review of the custody boundary and provider configuration.
- Explicit review of Fystack Sandbox evidence before any production consideration.

## 7. Honest status

This document is an implementation plan, not evidence that Fystack is already connected. No Fystack wallet, deposit, withdrawal, webhook, or live transaction is claimed as completed until reproducible Sandbox evidence is committed.

The existing AION X Stellar Testnet functionality and its historical transaction evidence remain separate and unchanged.
