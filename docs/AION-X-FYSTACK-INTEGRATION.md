# AION X — Fystack Wallet & Payment Integration

**Status:** Phase A foundation committed; authenticated provider connectivity and wallet operations remain incomplete.
**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure
**Owner:** Axis Ledger Lab Ltd

## 1. Scope and architecture decision

Fystack is an additional custody and wallet provider for AION X. It does not replace AION X, its existing Stellar Testnet implementation, or its financial-policy and audit boundaries.

- **Existing Stellar path:** keep the current Stellar Testnet + native XLM + Varial wallet-owner signing and Horizon reconciliation flow unchanged.
- **Fystack path:** a separate integration for Fystack-supported networks, beginning with Sandbox read-only discovery.
- **No implicit cross-chain execution:** a Stellar payment intent must never be routed to Fystack, and a Bitcoin intent must never be routed to the Stellar gateway.
- **No unsupported capability claims:** network and asset availability must be read from Fystack's live Networks/Assets API in the selected environment before any chain or asset is enabled.

The Fystack agent reference describes Bitcoin support and documents the btc deposit-address type in the REST API. However, its TypeScript SDK reference currently does not expose a Bitcoin AddressType, and the API reference lists BTC_MAINNET but does not establish BTC_TESTNET availability. Therefore AION X must not assume Bitcoin Testnet is enabled in Fystack Sandbox. The live Sandbox network catalogue is the acceptance source. The current published network list does not establish Stellar support, so AION X's existing Stellar integration remains separate.

## 2. Official Fystack resources

- Documentation index: https://docs.fystack.io/llms.txt
- Quickstart: https://docs.fystack.io/quickstart
- Wallets: https://docs.fystack.io/wallets
- Networks: https://docs.fystack.io/networks
- SDKs: https://docs.fystack.io/sdks
- Authentication: https://docs.fystack.io/authentication
- Policies: https://docs.fystack.io/policies
- Approval groups: https://docs.fystack.io/product/approval-group
- Webhooks: https://docs.fystack.io/webhooks
- Official agent skills: https://github.com/fystack/agent-skills

The official Fystack agent skill was reviewed from fystack/agent-skills. It requires current documentation and installed SDK type declarations to be treated as authoritative. The current SDK reference says Bitcoin deposit-address generation is not exposed by its AddressType; use the documented REST endpoint only after the Sandbox network and asset have been confirmed.

## 3. Provider boundary

Implement a dedicated Fystack adapter behind an AION X provider interface. The adapter must:

1. Create/list wallets only within the configured Fystack workspace.
2. Request deposit addresses only for a verified supported network and asset.
3. Read balances and transaction status without exposing credentials to the browser or agent runtime.
4. Initiate withdrawals only after AION X authorization and Fystack policy/approval checks both pass.
5. Verify webhook signatures using the documented Ed25519 public-key verification method.
6. Process webhook events idempotently; persist payload.idempotency_key for confirmed deposits and deduplicate retries transactionally.
7. Reconcile provider events against authoritative Fystack transaction/network data before marking a payment confirmed.
8. Preserve provider IDs, network code, asset ID, transaction hash, event timestamps and redacted evidence in the AION X audit trail.

The AION X agent credential remains intent-creation-only. It must never gain authority to approve, sign, broadcast, change Fystack policies, manage API keys, or bypass a human approval group.

## 4. Sandbox configuration

Server-side environment variables only:

| Variable | Purpose |
|---|---|
| FYSTACK_ENVIRONMENT | Must be sandbox; production is blocked in this integration stage |
| FYSTACK_API_KEY | Sandbox API key |
| FYSTACK_API_SECRET | Sandbox HMAC secret |
| FYSTACK_WORKSPACE_ID | Fystack workspace identifier |

Never commit credentials, paste them into chat, expose them to frontend bundles, or log request-signing headers. Fystack's official agent guide prefers Ed25519 client-key authentication where available; this first implementation currently defines an HMAC signing helper and must be upgraded only after the workspace's registered auth mode is confirmed. Store private signing material in an appropriate secret manager/KMS.

Production credentials and production endpoints remain disabled.

## 5. Current code implementation

The following foundation has been added to apps/api:

- FystackModule is registered in the NestJS application.
- GET /v1/fystack/status reports Sandbox configuration presence without returning secrets.
- GET /v1/fystack/networks reads the public Fystack Sandbox network catalogue.
- Production mode is blocked by the service.
- An HMAC canonical-string helper and unit tests cover uppercase method and the documented hex-then-base64 encoding.

This is **not yet authenticated workspace connectivity**. It does not yet list wallets, read balances, create wallets, issue Bitcoin deposit addresses, verify webhooks, create withdrawals, sign, or broadcast. The HMAC helper is not yet wired to authenticated API operations. Automated tests have been added but must still be run in CI or a local checkout before being marked passing.

## 6. Required governance

- Keep AION X's deterministic policy engine as an independent authorization layer.
- Require a distinct human approver wherever AION X policy requires it.
- Configure Fystack withdrawal policies and approval groups as a second, provider-side control.
- Do not allow the requester to self-approve where separation of duties is required.
- Bind approvals to the exact wallet, network, asset, destination, amount and transaction intent.
- Re-evaluate authorization if any bound field changes.
- Fail closed if Fystack policy status, approval status, webhook signature, or transaction verification is unavailable or ambiguous.
- Do not store private keys, seed phrases, MPC shares, or raw signing secrets in AION X.
- Fystack approval-group membership and withdrawal approval actions are dashboard-managed in the current docs; do not invent an API to approve transactions programmatically.

## 7. Delivery phases and acceptance criteria

### Phase A — Read-only discovery (Sandbox)
- [x] Add Fystack module, status endpoint and public network-catalogue endpoint.
- [x] Add HMAC signing helper and focused unit tests.
- [ ] Run API typecheck, build and Fystack tests in CI or local checkout.
- [ ] Configure Sandbox credentials and confirm workspace authentication mode.
- [ ] Read live network and asset catalogue; explicitly establish whether a Bitcoin test network is enabled.
- [ ] Implement authenticated wallet listing and balance reads after confirming the SDK/API contract.

### Phase B — Wallet and deposit flow (Sandbox)
- Create a named test wallet using a documented wallet type.
- Obtain a deposit address only for a network and asset verified in Sandbox.
- Receive a test deposit.
- Verify webhook signatures using the workspace Ed25519 public key and RFC 8785 canonicalization.
- Credit only deposit.confirmed, transactionally deduplicated by payload.idempotency_key.
- Confirm the deposit using provider/network evidence, not webhook arrival alone.

### Phase C — Governed withdrawals (Sandbox only)
- Create a withdrawal intent in AION X.
- Run AION X policy evaluation and reserve limits atomically.
- Require a distinct AION X human approval where policy requires it.
- Submit through Fystack only after provider-side policies and approval groups are satisfied.
- Use a persisted intent and idempotency key; the TypeScript SDK withdrawal method currently has no idempotency option, so do not retry blindly.
- Reconcile the resulting transaction and release/finalize reservations correctly.
- Prove duplicate requests, retries, altered destinations, expired approvals and denied policies cannot move funds.

### Phase D — Release review
- Automated tests for adapter, signature verification, idempotency, policy binding, error handling and reconciliation.
- PostgreSQL integration tests for persistence and audit rollback behavior.
- Independent security review of the custody boundary and provider configuration.
- Explicit review of Fystack Sandbox evidence before any production consideration.

## 8. Honest status

The Phase A code foundation is committed, but authenticated Fystack workspace connectivity and all wallet/payment operations remain incomplete. No Fystack wallet, deposit, withdrawal, webhook, or live transaction is claimed as completed until reproducible Sandbox evidence is committed.

The existing AION X Stellar Testnet functionality and its historical transaction evidence remain separate and unchanged.
