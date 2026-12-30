# AION X — Full Orbit Testnet Demo

A browser-based demonstration of a policy-gated Stellar Testnet payment using the user's own Varial wallet (formerly Freighter).

## What this demo proves
- A wallet public address is connected and checked against Stellar Testnet.
- The local fallback validates a constrained payment intent in the browser (maximum 1 XLM, native XLM only, valid destination and fee ceiling).
- The exact unsigned transaction is handed to Varial for explicit human review and signature.
- With the AION X API connected, the signed XDR is sent to the API execution boundary, verified against the exact authorization and wallet signature, and only then submitted to Stellar Testnet through Horizon. The local-only fallback validates and submits in the browser and is not a server-governed payment path.
- The app independently queries the transaction and its payment operation and compares source, destination, amount, asset type, success and ledger inclusion.

## Optional AION X backend policy integration

The demo can authenticate to the NestJS API and request a server-side authorization before it opens the wallet signing prompt. It sends the active agent UUID, organization, amount, asset code (XLM), network (stellar-testnet), recipient, and connected wallet public address. The API checks the active agent, organization freeze, spending policy, recipient/network allowlists, limits, approval threshold, idempotency, and binds the request to the submitted source wallet address.

To enable this path:
1. Configure and start the API from apps/api using PostgreSQL and the environment in .env.example.
2. Apply migrations with npx prisma migrate deploy and generate the Prisma client with npx prisma generate.
3. Set CORS_ORIGINS to the exact HTTPS origin serving the demo, then restart the API.
4. Use an existing active API account with an organization membership and an OPERATOR or higher role.
5. Ensure the organization has an ACTIVE agent and an enabled XLM policy whose recipient allowlist contains the destination and whose network allowlist contains stellar-testnet.
6. In the demo, authenticate to the API and select the organization.
7. For a human-originated test request, enter the ACTIVE agent UUID. For an agent-originated request, paste the one-time agent runtime credential issued from the Operations Console; the browser calls the agent-only endpoint and the API derives agent identity from that credential. The credential is cleared from the input after the request is accepted and is never stored by the demo.

The API login token is kept in page memory only; the password and MFA code fields are cleared after successful login. A policy response of PENDING_APPROVAL blocks the wallet signing step. A separate authorized approver must decide through the authenticated API before the payment can proceed. After the wallet signs, the connected demo calls POST /organizations/current/payment-authorizations/:id/execute with the signed XDR. The API independently verifies the signature and exact transaction fields, submits the already-signed envelope, and reconciles the result through Horizon. The browser then independently reads the transaction and payment operation. It reports backend reconciliation only when the API returns EXECUTED. If reconciliation is pending after submission, the transaction hash is retained for safe recovery; do not submit a second payment.

## Important security boundary

This is a hackathon prototype, not a production payment service. If the optional API is connected, the backend enforces its configured organization policy and binds the authorization to the connected source address, destination, amount and Testnet network. If the API is connected, the backend verifies and submits the wallet-signed envelope; it never signs and never receives a private key. If the API is not connected, only local demo rules are used and can be modified by the user, and the browser submits the signed envelope directly to Testnet. That fallback is for demonstration only and is not equivalent to server-side authorization or execution. The connected wallet retains its private keys; AION X never requests or receives a secret key. Use Testnet funds only.

## Requirements
- Node.js 22+
- A browser with the Varial wallet extension installed
- A Stellar Testnet account with test XLM

## Run locally
```bash
cd apps/demo
npm install
npm run dev
```

Open the local URL printed by Vite. Connect Varial with its network set to Testnet, enter a recipient G... public key and an amount up to 1 XLM, then run the policy checks. Review the transaction in Varial and approve it only if the details are correct.

## Build
```bash
npm run build
npm run preview
```

## Network and asset
- Network: Stellar Testnet
- Horizon: https://horizon-testnet.stellar.org
- Asset: native XLM (not USDC)
- Wallet SDK: @stellar/varial-sdk 7.0.0
- Stellar SDK: @stellar/stellar-sdk 17.5.0

The app only displays a transaction hash after Horizon submission and a subsequent transaction/operation read-back match. A successful local build, wallet prompt, or submission response alone is not represented as independent ledger verification.

## Operations console

The demo now includes a separate Operations Console view, available after authenticating with an organization user session. It uses the organization-scoped API routes and the selected organization context; it does not persist the access token beyond the current page session.

The console provides:
- Agent inventory and creation. New agents are always created PAUSED and require a separate ADMIN/OWNER activation.
- Agent status changes. Pausing or revoking an agent invalidates its active credentials.
- Credential issue, metadata listing and revocation. Issuance is restricted to ACTIVE agents and expiry is 1–90 days. The raw credential is displayed once in the browser and is not stored by the console.
- Payment-intent listing with status filtering and request attribution.
- Separate ADMIN/OWNER approval or rejection actions for pending payment intents. The API enforces authorization and records the decision in the audit chain.
- Append-only audit history and ADMIN/OWNER audit-chain integrity verification.

The console deliberately does not let an agent credential approve a request, link a wallet, sign, submit, reconcile or access wallet keys. The browser demo can submit an agent-originated request to `POST /v1/agent/payment-intents`; the human session remains separate for later status, approval and execution. Agent credentials can create payment intents only. The wallet owner remains responsible for local transaction signing and the Stellar Testnet payment demo remains a separate workflow.

### API access used by the console

- `GET /organizations/current/agents`
- `POST /organizations/current/agents`
- `PATCH /organizations/current/agents/:id/status`
- `GET /organizations/current/agents/:id/credentials`
- `POST /organizations/current/agents/:id/credentials`
- `POST /organizations/current/agents/:id/credentials/:credentialId/revoke`
- `GET /organizations/current/payment-authorizations?status=PENDING_APPROVAL`
- `GET /organizations/current/payment-authorizations?status=PENDING_APPROVAL`
- `POST /organizations/current/payment-authorizations/:id/decision`
- `POST /organizations/current/payment-authorizations/:id/execute`
- `GET /organizations/current/audit-events`
- `GET /organizations/current/audit-events/verify`

All organization routes require the authenticated human bearer session and the selected `X-Organization-Id` header. The console hides privileged controls for roles that cannot use them, while the API remains the enforcement boundary.
