# AION X — Full Orbit Stellar Testnet Demo

A browser-based, API-backed demonstration of constrained agent-originated payment requests on Stellar Testnet. An agent credential can request a payment intent, but server-side policy, a separate human approval and the wallet owner's explicit signature remain required.

## What the integrated flow demonstrates

1. Authenticate an existing AION X user and load organisation memberships.
2. Select an organisation and manage its agents as OWNER/ADMIN.
3. Create an agent in PAUSED state, activate/pause/revoke it, explicitly grant `payments:intents:create`, then issue a short-lived credential.
4. Display a credential token once; keep it in page memory for the browser demo. Credential listing returns metadata only.
5. Authenticate an agent-originated runtime request with its least-privilege credential and submit a payment intent bound to that organisation and agent.
6. Enforce credential expiry/revocation, agent status, organisation/agent binding, rate limits, sponsor attribution, payment policy and idempotency.
7. Require a different authorised human to approve the intent. The sponsor/requester cannot approve their own request.
8. Ask the linked wallet owner to review and sign the exact transaction locally. AION X does not receive the wallet secret key.
9. Reserve the exact signed transaction hash through the API before the browser broadcasts the same signed envelope.
10. Independently query Stellar Horizon and verify the transaction and matching native-XLM payment operation before marking the intent CONFIRMED.
11. Display the verified transaction hash and ledger receipt.

The backend uses PostgreSQL through Prisma. Agent lifecycle, credential and payment events are auditable. Wallet signing remains a human-controlled boundary.

## Honest implementation boundary

- **Implemented:** organisation-scoped agent lifecycle; PAUSED-by-default agents; OWNER/ADMIN status controls; one-time short-lived credentials; metadata-only credential listing; credential revocation; agent-originated payment-intent API/UI; policy and distinct human approval workflow; wallet linking; human wallet signing; pre-broadcast hash reservation; Horizon reconciliation.
- **Agent authority limit:** credentials have the `payments:intents:create` scope. Agents cannot approve, sign, broadcast, reconcile, link wallets, access human-session routes or access private keys.
- **Not implemented/claimed:** autonomous signing, custody of user keys, production Mainnet payments, multi-chain settlement, security certification, independent security audit or regulatory approval.
- **Network/asset:** Stellar Testnet and native XLM only. Do not use real funds.

## Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 16+ for the API.
- A dedicated disposable AION X user database.
- An existing AION X user account with organisation membership. Public self-registration/account provisioning is not part of this demo.
- Separate authorised organisation users for a policy requiring multiple approvals.
- A supported Varial/Stellar wallet configured for Stellar Testnet.
- Test XLM in the signing wallet.
- A browser. For mobile WalletConnect, configure a public WalletConnect project ID.

## Run locally

### 1. Configure and start the API

From the repository root, copy `apps/api/.env.example` to `apps/api/.env`. Set:

- `DATABASE_URL` to a dedicated disposable PostgreSQL database.
- `MFA_ENCRYPTION_KEY` to a securely generated base64-encoded 32-byte key.
- `CORS_ALLOWED_ORIGINS` to the exact browser origin, e.g. `http://localhost:5173`.
- `WALLET_LINK_DOMAIN` to the local browser host, e.g. `localhost:5173`.

Never use a production/shared database. Never commit `.env`, database URLs, passwords, MFA keys, wallet secrets or recovery phrases.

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
npm run test:agents
npm run test:wallet-links:integration
npm run start:dev
```

The API listens at `http://localhost:3000/v1` by default. Apply migrations only to the disposable database configured in `DATABASE_URL`.

### 2. Start the browser demo

In a second terminal:

```bash
cd apps/demo
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. The API base URL defaults to `http://localhost:3000/v1`. For a remote API, set the public build-time variable `VITE_API_BASE_URL` to a dedicated HTTPS API URL ending in `/v1`. Do not use a production API as a staging substitute.

### 3. Build the browser demo

```bash
cd apps/demo
npm ci
npm run build
npm run preview
```

## Judge walkthrough

1. Start the API and demo using a disposable PostgreSQL database and the same reviewed candidate commit.
2. Sign in as an OWNER/ADMIN and select the organisation.
3. Create an agent; verify its initial PAUSED state.
4. Activate the agent, grant `payments:intents:create`, then issue a short-lived credential. Keep the one-time token private.
5. Verify credential listing returns metadata only and does not return the secret.
6. Use the agent runtime flow to submit a payment intent with the agent credential.
7. Demonstrate rejected cases: wrong organisation/agent, paused or revoked agent, expired credential, rate limit and over-policy-limit request.
8. Confirm the sponsor/requester cannot approve its own request.
9. Sign in as a different authorised member and approve the intent.
10. Link the wallet owner's Testnet account using the SEP-53 flow.
11. Review and explicitly sign the approved transaction in the wallet.
12. Verify the exact transaction hash was reserved before broadcast and that the same signed transaction was submitted.
13. Wait for backend Horizon reconciliation and confirm the intent only becomes CONFIRMED after the matching payment operation is verified.
14. Open the same hash in Stellar Horizon or Stellar Expert.
15. Revoke the credential and verify a subsequent agent request is rejected.

If the browser closes after hash reservation or submission, do not create a second payment to retry. Refresh the intent and use the recorded-hash reconciliation path.

## Optional mobile WalletConnect configuration

Create `apps/demo/.env.local`:

```env
VITE_WALLETCONNECT_PROJECT_ID=your_public_walletconnect_project_id
```

Restrict the WalletConnect project to the exact HTTPS demo origin. This is a public client identifier, not a wallet secret. A successful build does not prove live mobile return-to-app compatibility; record a real-device test separately.

## Security boundaries

- AION X never asks for or receives a wallet seed phrase or private key.
- Agent credentials are least-privilege, organisation/agent-bound and revocable.
- Agent credentials cannot approve, sign, broadcast or reconcile payments.
- A separate authorised human approves; the wallet owner signs.
- Policy limits, distinct approvals and idempotency are checked server-side.
- The exact transaction hash is reserved before broadcast.
- Horizon reconciliation checks the on-chain transaction against the persisted intent.
- Stellar Testnet-only restrictions are deliberate.

This is not a production payment service. Do not use real funds. Production readiness requires, at minimum, independent security review, live desktop/mobile wallet compatibility tests, operational monitoring and recovery procedures, legal/compliance review, and a separately approved production release.

## CI verification

The repository includes GitHub Actions workflows for the demo build, API identity checks and API/PostgreSQL validation. Review the exact commit's workflow checks before treating a build or test as passed. A local build, PR creation, or previously green workflow on a different commit is not evidence that the current commit passed.
