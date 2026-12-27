# AION X — Full Orbit Stellar Testnet Demo

A browser-based, API-backed demonstration of a human-governed native-XLM payment on Stellar Testnet. The browser authenticates to the AION X API, submits a payment intent, waits for the required distinct human approvals, asks the linked Varial wallet to sign, records the exact transaction hash before broadcast, and requests server-side Horizon reconciliation.

This is a hackathon prototype. The demo is **operator-triggered**: it does not yet run an autonomous agent runtime that originates payment requests without a human operator.

## What the integrated flow demonstrates

1. Authenticate an existing AION X user and load organisation memberships.
2. Connect a Stellar Testnet wallet and link it to the authenticated organisation member using a one-time SEP-53 challenge.
3. Load or configure the organisation's XLM Testnet payment policy (OWNER/ADMIN).
4. Submit a payment intent to the NestJS API. The API validates the destination, decimal amount, idempotency key, enabled policy, per-transaction limit, daily reserved total, and optional active agent association.
5. A different authorised organisation member records each approval. The requester cannot approve their own request; the policy's distinct approval threshold must be met.
6. The linked wallet owner reviews and signs the exact transaction. AION X does not receive the wallet secret key.
7. The browser checks the signed XDR against the approved source, destination, amount, native asset, network, fee ceiling, and unchanged transaction hash.
8. The API records the exact transaction hash and linked source wallet before the browser broadcasts the signed envelope.
9. The API independently queries Stellar Horizon and verifies transaction success, source, exactly one matching native-XLM payment operation, destination, amount, and memo before marking the intent CONFIRMED.
10. The demo retrieves the final ledger receipt and displays the verified transaction hash and ledger.

The backend uses PostgreSQL through Prisma. Payment state and audit events are persisted by the API; the wallet remains the signing boundary.

## Honest implementation boundary

- **Implemented:** API-backed policy configuration, payment-intent creation, distinct human approvals, wallet identity linking, pre-broadcast hash reservation, Horizon reconciliation, and browser wallet signing flow.
- **Current demo limitation:** the UI labels the sample as an operator-triggered payment. It does not yet provide a complete autonomous agent runtime, agent credential issuance, or an agent-originated tool-call lifecycle. The optional `agentId` API field can associate an intent with an already-active agent, but this demo does not create or select an agent.
- **Not implemented/claimed:** autonomous signing, custody of user keys, production Mainnet payments, multi-chain settlement, security certification, independent security audit, or regulatory approval.
- **Network/asset:** Stellar Testnet and native XLM only. Do not use real funds.

## Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 16+ for the API.
- An existing AION X user account with organisation membership. The demo does not include public self-registration or account provisioning.
- Two distinct authorised organisation users for a policy requiring two approvals (one may submit; a different member must approve).
- Varial wallet (formerly Freighter) on Stellar Testnet.
- Test XLM in the signing wallet.
- A browser. For mobile WalletConnect, a configured public WalletConnect project ID is required.

## Run locally

### 1. Configure and start the API

From the repository root, copy `apps/api/.env.example` to `apps/api/.env`. Set:

- `DATABASE_URL` to a dedicated disposable AION X PostgreSQL database.
- `MFA_ENCRYPTION_KEY` to a securely generated base64-encoded 32-byte key.
- `CORS_ALLOWED_ORIGINS` to the exact browser origin, e.g. `http://localhost:5173`.
- `WALLET_LINK_DOMAIN` to the local browser host, e.g. `localhost:5173`.

Never use the AXIS Battery database or a production database. Never commit `.env`, database URLs, passwords, MFA keys, wallet secrets, or recovery phrases.

Then:

```bash
cd apps/api
npm ci
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run build
npm run typecheck
npm run test:identity
npm run test:payments
npm run test:wallet-links:integration
npm run start:dev
```

The API listens at `http://localhost:3000/v1` by default. Apply migrations only to the dedicated disposable database named in `DATABASE_URL`.

### 2. Start the browser demo

In a second terminal from the repository root:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. The API base URL defaults to `http://localhost:3000/v1`. For a remote API, set the public build-time variable `VITE_API_BASE_URL` to an HTTPS URL ending in `/v1`.

### 3. Build the browser demo

```bash
cd apps/demo
npm ci
npm run build
npm run preview
```

## Judge walkthrough

1. Start the API against a dedicated PostgreSQL database with migrations applied.
2. Start the demo and authenticate using an existing AION X account.
3. Select the organisation. An OWNER/ADMIN can save an XLM Testnet policy. For a 10 XLM example, both the per-transaction and daily caps must allow at least 10 XLM.
4. Connect Varial on Stellar Testnet and use the SEP-53 flow to link the public address to the selected account.
5. Enter a valid recipient and amount; create the payment intent.
6. Sign in as a **different** authorised organisation member and approve the request. Repeat until the policy's required distinct approval count is met.
7. Return to the linked signing account, refresh the queue, and select **Sign & submit with wallet** on the APPROVED intent.
8. Review the exact recipient, amount, and fee in Varial. Approve only if correct.
9. Wait for the API to reconcile the pre-recorded hash against Stellar Horizon. A successful result must show CONFIRMED and a ledger receipt.
10. Open the transaction hash in Stellar Horizon or Stellar Expert and independently verify the on-chain transaction.

If the browser closes after hash reservation or Horizon submission, do not create a new payment to “retry”. Refresh the intent and use the recorded-hash reconciliation path.

## Optional mobile WalletConnect configuration

Create `apps/demo/.env.local`:

```env
VITE_WALLETCONNECT_PROJECT_ID=your_public_walletconnect_project_id
```

Allow the exact HTTPS demo origin in the WalletConnect project settings. This is a public client identifier, not a wallet secret. The mobile path requests only `stellar:testnet`. A successful build does not prove a live Varial Mobile session or return-to-app compatibility; record a real-device test separately.

## Security boundaries

- AION X never asks for or receives a wallet seed phrase or private key.
- The human wallet owner reviews and signs the transaction.
- API routes require a bearer token and organisation context; role checks protect administrative and payment actions.
- Policy limits and distinct approvals are checked server-side.
- The exact transaction hash is reserved before broadcast to prevent replacing an intent with a different transaction after a retry.
- Horizon reconciliation checks the chain transaction and operation against the persisted intent.
- Testnet-only restrictions are deliberate.

This is not a production payment service. Do not use real funds. Production readiness requires, at minimum, independent security review, live desktop/mobile wallet compatibility tests, operational monitoring and recovery procedures, legal/compliance review, and a separately approved production release.

## CI verification

The repository includes GitHub Actions workflows for the demo build and API/PostgreSQL validation. Review the exact commit's workflow checks before treating a build or test as passed. A local build, PR creation, or previously green workflow on a different commit is not evidence that the current commit passed.
