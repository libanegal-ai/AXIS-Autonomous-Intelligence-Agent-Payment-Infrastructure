# AION X
### Autonomous Agent Payment Guard for Stellar
**AI Agent Wallet & Payment Infrastructure**

> Intelligence That Pays. Infrastructure That Trusts. Payments That Scale.

**Developed by Axis Ledger Lab Ltd**

## Stellar Hacks: Full Orbit 2026

AION X is a focused, verifiable payment-control workflow for AI-agent systems.

**Hackathon MVP:** a simulated procurement agent requests a payment; the AION X API can enforce organization spending policy; the user signs the exact transaction in Varial; the app checks the signed XDR before broadcast; and Horizon provides independent transaction and operation evidence.

### Current implementation

- Standalone Vite/TypeScript browser demo using the official Varial SDK.
- Non-custodial wallet connection and explicit user signing.
- Native XLM payments on Stellar Testnet only.
- Signed-XDR checks for source, destination, amount, asset, network, fee ceiling and unchanged transaction hash before broadcast.
- Horizon submission and independent read-back of the transaction and payment operation.
- Optional authenticated AION X API integration for organization membership, active-agent checks, emergency freeze, spending policy, recipient/network allowlists, limits, approval threshold, idempotency and source-wallet binding.
- Prisma migration adds the source wallet address to payment authorization records.
- GitHub Actions: browser TypeScript/Vite build passed; API Prisma generation, typecheck and identity/policy/wallet/Stellar tests passed.

**Testnet evidence:** A user-reported 10 XLM native-asset Testnet transfer is recorded in [the payment evidence note](docs/AION-X-TESTNET-PAYMENT-EVIDENCE-001.md), with a [Stellar Expert transaction link](https://stellar.expert/explorer/testnet/tx/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) and [Horizon record](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099). This is a manually initiated wallet-to-wallet transfer, not yet an AION X agent-authorized payment. The AION X backend has not yet independently reconciled this hash into a payment authorization record.

**Evidence boundary:** CI proves code compilation and automated tests, not a live wallet payment. The supplied Testnet transaction is recorded separately and must be independently read back by the application before it can be claimed as AION X execution evidence. The “Procurement Agent” shown in the current demo is a simulated agent identity; a live LLM agent runtime is not included. The browser-only fallback is demonstration-only and can be modified by the user.

## The problem and solution

AI agents can increasingly initiate real-world actions, but model access should never equal unrestricted payment authority. AION X separates the stages:

1. Agent intent — what payment is being requested?
2. Organization policy — is this agent permitted to request this amount, recipient and network?
3. Human authorization — does the user approve the exact transaction in their wallet?
4. Transaction integrity — does the signed XDR still match the approved intent?
5. Independent evidence — did the network include the exact payment successfully?

AI model processes must never receive unrestricted private-key access.

## Who it is for

- Developers building AI agents that need controlled payment capabilities.
- Fintech and payment teams exploring machine-to-machine settlement.
- Businesses that need policy controls, approvals and auditability around automated payments.
- Stellar ecosystem builders integrating agent workflows with digital payments.

## Stellar integration

- Network: Stellar Testnet.
- Asset: native XLM only in the current demo; no USDC support is claimed.
- Wallet: Varial (formerly Freighter), non-custodial.
- SDKs: `@stellar/stellar-sdk` 17.5.0 and `@stellar/varial-sdk` 7.0.0.
- Horizon: `https://horizon-testnet.stellar.org`.
- No Mainnet, real funds, production custody or security certification.

## Repository structure

- `apps/api/` — NestJS API foundation, identity, organization access, financial policy and signing-boundary modules.
- `apps/demo/` — standalone browser wallet and Stellar Testnet demo.
- `docs/` — engineering blueprint, phase notes, custody architecture, provider evaluation and Full Orbit presentation script.

## Run the browser demo

Requirements: Node.js 22+, Varial browser extension and a Stellar Testnet account funded with test XLM.

```bash
cd apps/demo
npm install
npm run dev
```

Open the Vite URL, connect Varial on Testnet, enter a valid recipient and a small amount (up to 1 XLM), then review the transaction in the wallet before approving.

See [apps/demo/README.md](apps/demo/README.md) for optional API setup and security boundaries.

## Run the API

Requirements: Node.js 22+ and PostgreSQL.

```bash
cd apps/api
npm install
cp .env.example .env
# Set DATABASE_URL and MFA_ENCRYPTION_KEY in .env
npx prisma migrate deploy
npx prisma generate
npm run typecheck
npm run test:identity
npm run test:policy
npm run test:wallet
npm run test:stellar
npm run test:signing
npm run test:xdr
npm run test:custody
npm run start:dev
```

For browser-to-API requests, configure `CORS_ORIGINS` to the exact demo origin (default local origin: `http://localhost:5173`). The API integration requires an existing active account, organization membership, active agent and enabled XLM spending policy. Signup and self-service provisioning are not part of this baseline.

## Security principles

- AI model processes must not receive private keys or unrestricted signing access.
- Wallet signing remains user-controlled in the browser demo.
- The signed transaction is checked again before broadcast.
- API access is authenticated and organization-scoped.
- Enforce least privilege, spending limits, recipient allowlists, network restrictions, idempotency and emergency freeze.
- Verify network outcomes from independent Horizon evidence.
- Never commit secrets, private keys, seed phrases or production credentials.

## Full Orbit delivery checklist

- [x] Public repository and project overview.
- [x] Browser demo and Varial user-controlled signing flow implemented.
- [x] Optional server-side policy authorization integrated.
- [x] Signed-XDR intent checks before broadcast.
- [x] Horizon transaction and operation read-back implemented.
- [x] Browser build and API automated CI checks passed.
- [ ] Clean-clone end-to-end rehearsal with a real Varial wallet.
- [ ] Successful Testnet payment and independently verifiable transaction hash.
- [ ] Backend reconciliation of verified on-chain execution into the authorization record.
- [ ] Live AI agent runtime; current agent identity is simulated.
- [ ] Final recorded demo video and submission.

## Demo and judging preparation

See [AION X Full Orbit Demo Script](docs/AION-X-FULL-ORBIT-DEMO-SCRIPT.md) for the 2-minute presentation, rehearsal checklist, judging-criteria mapping and claims discipline.

## Project status

This is a hackathon prototype, not a production payment service. The optional browser-to-API policy path does not yet invoke the backend isolated signing coordinator or reconcile the resulting Testnet payment into the API authorization record. No custody provider has been selected or integrated. No regulatory approval, independent security audit, certification or Mainnet readiness is claimed.

**Axis Ledger Lab Ltd**  
Project: AION X  
Category: AI Agents · Financial Infrastructure · Blockchain Payments
