# AION X — Governed Stellar Testnet Demo

A browser-based demonstration of the AION X non-custodial, policy-governed payment flow. The browser connects a user's Stellar Testnet wallet; the API evaluates policy, records human approval, validates and reserves the signed transaction hash before broadcast, and independently reconciles the transaction through Stellar Horizon.

## Governed flow

1. Authenticate a human account with the AION X API and select an organization.
2. Connect a Stellar Testnet wallet and complete the one-time SEP-53 wallet-link proof for that same account and organization.
3. As an organization ADMIN, issue a short-lived agent credential for the registered active AION Agent UUID. The raw token is shown once; only its SHA-256 digest is stored by the API. The demo sends the payment request to `/agent-runtime/payment-intents` using that scoped bearer credential, so the API records the agent as the request actor and derives its organization and agent identity from the credential—not from browser-supplied identity fields.
4. If policy requires human approval, authenticate a **different** OWNER account in the same organization and approve the pending intent. The human who issued the agent credential is also prohibited from approving intents created with that credential; the API enforces this against the persisted credential-to-intent relationship, not just the browser UI.
5. The linked wallet owner reviews and signs the exact transaction locally. The browser sends only the signed XDR to AION X.
6. The API verifies the signer and exact intent fields, then persists the transaction hash and audit event before the browser broadcasts the exact signed transaction.
7. The browser submits the reserved transaction to Stellar Testnet. The API independently queries Horizon and checks the reserved hash, source, successful ledger record and exact payment operation before marking the intent CONFIRMED.

The browser-local direct-payment demo path is disabled. A wallet signature alone is not treated as payment authorization or settlement evidence.

## Security boundary and scope

- Non-custodial: private keys and seed phrases remain inside the wallet; the API never receives keys, signs or broadcasts.
- The API only accepts native XLM on Stellar Testnet in this demo. USDC and Mainnet are not enabled.
- Payment limits, permitted recipients/assets and approval thresholds are evaluated by the server-side PaymentPolicy, not by browser-local demo rules.
- The agent credential can create payment intents only; it cannot manage policy, approve, sign, broadcast, reconcile or access wallet keys.
- The agent identity and organization are derived from the credential by the API; the browser cannot substitute another agent identity.
- The requester cannot self-approve. The optional second approver must authenticate as an OWNER in the same organization.
- The API reserves the exact signed transaction hash before broadcast. The browser must broadcast only that signed transaction.
- A reserved hash is not proof of submission. Only independent Horizon reconciliation can produce CONFIRMED.
- A missing transaction may remain retryable until the signed transaction time bound expires. A transaction visible on Horizon whose operation record is not yet indexed remains retryable and is not incorrectly expired.
- The demo and API are still a Testnet engineering candidate, not production payment infrastructure. No Mainnet, autonomous agent signing, key custody, certification, or production readiness is claimed.

## Prerequisites

- Node.js 22+
- PostgreSQL 16 for the API
- AION X API running with its ordered migrations applied
- An active agent in the selected organization with an enabled PaymentPolicy
- Two separate organization accounts when human approval is required: requester/operator and OWNER approver
- A Stellar Testnet wallet with test XLM
- An exact CORS origin and WALLET_LINK_DOMAIN configured on the API
- WalletConnect project ID for mobile WalletConnect sessions

## API configuration

Set VITE_API_BASE_URL to the public API URL including the version prefix, for example https://api.example.test/v1. For local development the default is http://localhost:3000/v1. Remote API origins must use HTTPS. This Vite variable is public configuration only and must never contain credentials.

For mobile WalletConnect, set VITE_WALLETCONNECT_PROJECT_ID in apps/demo/.env.local. Allow the exact demo origin in the WalletConnect project settings. Do not store private keys, seed phrases or recovery codes in environment files.

Do not point the demo at another project's database or a production API. Use an isolated AION X PostgreSQL database for staging and validation.

## Run locally

~~~bash
cd apps/demo
npm install
npm run dev
~~~

Open the Vite URL. Authenticate an organization ADMIN with AION X, select the organization, and enter an existing active Agent UUID. Issue a short-lived scoped agent credential and keep the one-time token secret (or paste a previously issued token). Connect the Testnet wallet and verify/link it to the human account. Enter recipient and amount, then send the agent-originated request using the credential. If the server-side policy requires approval, authenticate a separate OWNER account and approve it. Finally, sign in the linked wallet and allow the demo to reserve, broadcast and request independent reconciliation.

If the policy rejects the intent, the API returns the policy reason. Do not weaken a production policy merely to make the demo succeed.

## Build

~~~bash
npm run build
npm run preview
~~~

## Network and asset

- Network: Stellar Testnet
- Horizon: https://horizon-testnet.stellar.org
- Asset: native XLM only
- Stellar SDK: @stellar/stellar-sdk 17.5.0
- Wallet: Varial browser extension or Stellar Wallets Kit / WalletConnect

## iPhone / mobile wallet linking

Configure VITE_WALLETCONNECT_PROJECT_ID, use an HTTPS demo origin, and connect through the WalletConnect option. The wallet must be on Stellar Testnet. The live iPhone connection, wallet approval and return-to-app flow still require physical-device validation; a successful TypeScript/Vite build does not prove mobile wallet compatibility.

## Validation and release gates

Exact-head CI must pass Prisma generation/schema validation, PostgreSQL migrations, API type-check, payment/identity tests, wallet-link PostgreSQL HTTP integration tests and the demo build. Before merge/release, additionally complete live desktop and iPhone wallet tests, a governed Stellar Testnet end-to-end payment with independent Horizon evidence, an isolated staging deployment and an independent security review.

Use Testnet funds only.
