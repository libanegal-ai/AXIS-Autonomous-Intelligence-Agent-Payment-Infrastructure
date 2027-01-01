# AION X — Fystack Wallet & Payment Integration

**Status:** Sandbox-only authenticated wallet-list and balance-read operations are implemented and covered by automated tests. Live workspace credential handshake remains unverified; no write or transaction-execution capability is enabled.
**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure
**Owner:** Axis Ledger Lab Ltd

## 1. Scope and architecture decision

Fystack is an additional custody and wallet provider for AION X. It does not replace AION X, its existing Stellar Testnet implementation, or its financial-policy and audit boundaries.

- **Existing Stellar path:** keep the current Stellar Testnet + native XLM + Varial wallet-owner signing and Horizon reconciliation flow unchanged.
- **Fystack path:** a separate integration for Fystack-supported networks, beginning with Sandbox read-only discovery.
- **No implicit cross-chain execution:** a Stellar payment intent must never be routed to Fystack, and a Bitcoin intent must never be routed to the Stellar gateway.
- **No unsupported capability claims:** network and asset availability must be read from Fystack's live Networks/Assets API in the selected environment before any chain or asset is enabled.

The current Fystack Networks documentation explicitly lists Bitcoin Testnet as BTC_TESTNET and states that testnets are available in Sandbox. The Wallets REST API documents address_type=btc, and the official TypeScript SDK source defines AddressType.Bitcoin. The SDK source also confirms that Environment.Sandbox resolves to https://api.enterprise-sandbox.fystack.io/api/v1, matching the discovery adapter's base URL. AION X must still verify the live Sandbox network catalogue, asset catalogue, and network enabled/health fields before enabling any network or asset. The published Networks table does not list Stellar; AION X's existing Stellar implementation remains separate.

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

The official Fystack agent skill and TypeScript SDK source were reviewed. The SDK's Environment.Sandbox base URL is confirmed as https://api.enterprise-sandbox.fystack.io/api/v1, and its enum includes AddressType.Bitcoin. Current official docs list BTC_TESTNET for Sandbox. Treat the live Sandbox catalogue and SDK/API contract as authoritative at runtime; do not assume an asset is enabled merely because its network is listed.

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
| FYSTACK_ORGANIZATION_ID | Exact AION X organization UUID allowed to access this one configured Fystack workspace; wallet listing is denied if missing or mismatched |

Never commit credentials, paste them into chat, expose them to frontend bundles, or log request-signing headers. Fystack's official agent guide prefers Ed25519 client-key authentication where available; this first implementation currently defines an HMAC signing helper and must be upgraded only after the workspace's registered auth mode is confirmed. Store private signing material in an appropriate secret manager/KMS.

Before wallet reads can be used on Render, set these values on the existing `aion-x-api` service's Environment page (never paste the key or secret into ChatGPT):

1. `FYSTACK_API_KEY` — the Sandbox API key from the Fystack Sandbox workspace.
2. `FYSTACK_API_SECRET` — the matching Sandbox HMAC secret.
3. `FYSTACK_WORKSPACE_ID` — that Fystack workspace's ID.
4. `FYSTACK_ORGANIZATION_ID` — the UUID of the one AION X organization allowed to use that workspace.

`FYSTACK_ENVIRONMENT=sandbox` is already configured on the Render API service. To find the AION X organization UUID, sign in to AION X and call the authenticated `GET /v1/auth/organizations` endpoint; use the `id` belonging to the intended organization. Keep the Bearer session private. The Fystack wallet endpoints require an OWNER or ADMIN membership in that exact organization. Do not set a placeholder organization ID.

Production credentials and production endpoints remain disabled.

## 5. Current code implementation

The following Sandbox-only read integration is implemented in apps/api:

- FystackModule is registered in the NestJS application.
- GET /v1/fystack/status requires a valid AION X Bearer session and reports Sandbox configuration presence without returning secrets, including whether the workspace-to-organization binding is configured.
- GET /v1/fystack/networks requires a valid AION X Bearer session and reads the public Fystack Sandbox network catalogue.
- The Fystack controller authenticates the AION X session before invoking either endpoint; focused controller tests cover missing/malformed credentials and the authenticated request path.
- The service fails closed unless FYSTACK_ENVIRONMENT is explicitly set to sandbox; production and unset environments are blocked.
- The public network-catalogue response is shape-validated before being returned. The Sandbox base URL has been cross-checked against the official Fystack TypeScript SDK source. An HMAC canonical-string helper and unit tests cover uppercase method, documented hex-then-base64 encoding, and fail-closed environment selection.

The authenticated Sandbox wallet-list and wallet-balance read operations are implemented using the documented Fystack HMAC headers. Both operations are deliberately read-only and tenant-bound to one AION X organization via `FYSTACK_ORGANIZATION_ID`; the caller must be an OWNER or ADMIN in that exact organization. Wallet creation, deposit addresses, webhooks, withdrawals, signing and broadcasting are not implemented. The Fystack workspace credentials must still be configured privately in Render and the live workspace handshake must be verified there. GitHub Actions run 832 completed successfully on commit 05425e8. The expanded GitHub Actions run 836 completed successfully on commit `7c7b155`. The latest run 848 completed successfully on commit `584bde5`: API type-check, identity/financial-policy/wallet/Stellar boundary tests, Fystack request-signing, secret-safe readiness, organization-role isolation, wallet-list and balance-read tests, PostgreSQL 18 migration validation, governed-payment/agent-credential/wallet-link replay-race integration tests, and database-enforced audit append-only trigger verification all passed. See [run 848](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/53074754832). This does not prove live Sandbox credentials or wallet operations.

## 6. Render deployment state

- API service: `aion-x-api` — https://aion-x-api-knbr.onrender.com
- Latest verified API deployment for this integration: `dep-dcrgq12vcj2c73f46j20`, status `live`, commit `06ceb78d`.
- `FYSTACK_ENVIRONMENT=sandbox` is set on the Render API service.
- The Render environment key audit showed that `FYSTACK_API_KEY`, `FYSTACK_API_SECRET`, `FYSTACK_WORKSPACE_ID`, and `FYSTACK_ORGANIZATION_ID` are not yet configured. Therefore live authenticated Fystack wallet requests are not yet enabled. Add them privately as described above; no credentials are stored in this repository.

## 7. Required governance

- Keep AION X's deterministic policy engine as an independent authorization layer.
- Require a distinct human approver wherever AION X policy requires it.
- Configure Fystack withdrawal policies and approval groups as a second, provider-side control.
- Do not allow the requester to self-approve where separation of duties is required.
- Bind approvals to the exact wallet, network, asset, destination, amount and transaction intent.
- Re-evaluate authorization if any bound field changes.
- Fail closed if Fystack policy status, approval status, webhook signature, or transaction verification is unavailable or ambiguous.
- Do not store private keys, seed phrases, MPC shares, or raw signing secrets in AION X.
- Fystack approval-group membership and withdrawal approval actions are dashboard-managed in the current docs; do not invent an API to approve transactions programmatically.

## 8. Delivery phases and acceptance criteria

### Phase A — Read-only discovery (Sandbox)
- [x] Add Fystack module, status endpoint and public network-catalogue endpoint.
- [x] Add HMAC signing helper and focused unit tests.
- [x] Require a valid AION X Bearer session for Fystack status/network endpoints and add controller tests.
- [x] Run PostgreSQL integration, audit append-only, API type-check, identity/policy/wallet/Stellar and Fystack safety tests in GitHub Actions (run 848 succeeded).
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

## 9. Honest status

The Phase A foundation and the authenticated, organization-bound Sandbox wallet-list code are committed; automated CI coverage verifies request signing, fail-closed configuration and tenant/role enforcement. The live Fystack workspace request still requires private Render environment configuration and a successful live Sandbox check. Official Fystack docs list BTC_TESTNET in Sandbox, but live asset availability, balances, deposit addresses, webhook verification, withdrawals and live transactions remain unverified or incomplete. No Fystack wallet, deposit, withdrawal, webhook, or live transaction is claimed as completed until reproducible Sandbox evidence is committed.

The existing AION X Stellar Testnet functionality and its historical transaction evidence remain separate and unchanged.
