# AION X
### Autonomous Agent Payment Guard for Stellar
**AI Agent Wallet & Payment Infrastructure**

> Intelligence That Pays. Infrastructure That Trusts. Payments That Scale.

**Developed by Axis Ledger Lab Ltd**

## Stellar Hacks: Full Orbit 2026

AION X is being shaped for Stellar Hacks: Full Orbit 2026 as a focused, verifiable agent-payment workflow.

**Hackathon MVP:** an AI agent requests a payment; AION X checks identity, permissions, limits, destination and approval requirements; a controlled signing boundary authorizes the exact Stellar transaction; and the resulting on-chain outcome is independently verified.

The project connects two directions in the Stellar ecosystem: AI-agent payments and secure stablecoin payment infrastructure. The initial evaluation environment is Stellar Testnet.

**Honest status:** this branch includes a standalone browser demo using the official Varial SDK, human wallet signing, Testnet submission and independent Horizon read-back. An optional authenticated AION X API integration requests server-side spending-policy authorization and binds the request to the source wallet address, recipient, amount and Testnet network. Neither the frontend build nor live wallet/Testnet execution has been verified in this development session; no live transaction hash is claimed. The browser-only fallback is demonstration-only.

## What it does

AION X is a proposed financial infrastructure platform for AI agents and policy-governed digital payments. The Full Orbit MVP narrows this larger direction to one flow:

1. An agent submits a payment intent.
2. AION X validates the agent, wallet, network, asset issuer, destination and amount.
3. Financial policies check limits, allowlists, freeze state, idempotency and required approvals.
4. An authorization boundary validates the exact Stellar transaction payload.
5. An isolated or user-controlled signer signs only an authorized transaction.
6. The signed transaction is submitted to Stellar Testnet.
7. AION X independently verifies the transaction hash and ledger evidence.

AI model processes must never receive unrestricted private-key access.

## Who it is for

- Developers building AI agents that need controlled payment capabilities.
- Fintech and payment teams exploring machine-to-machine settlement.
- Businesses that need policy controls, approvals and auditability around automated payments.
- Stellar ecosystem builders integrating agent workflows with stablecoin payments.

## Stellar integration

- Network: Stellar Testnet for the hackathon MVP.
- SDK: @stellar/stellar-sdk, pinned in the API package.
- Current capability: Testnet account snapshot retrieval and local construction of an unsigned classic-asset payment XDR.
- Not yet evidenced: end-to-end signing, broadcast, a live transaction hash, or successful independent ledger verification.
- Asset: use a clearly identified Testnet asset. Never claim support based on a token symbol alone; record the exact issuer address.

## Repository structure

- apps/api/ — NestJS API foundation, identity, policy, Stellar and signing modules.
- docs/ — engineering blueprint, phase notes, custody architecture and evaluation material.

## How to run

### Browser Testnet demo\n\nThe standalone demo uses Varial (formerly Freighter) for non-custodial wallet signing. It currently supports native XLM on Stellar Testnet only. See [apps/demo/README.md](apps/demo/README.md) for security boundaries and details.\n\n```bash\ncd apps/demo\nnpm install\nnpm run dev\n```\n\nThe connected wallet must be set to Testnet and funded with test XLM. Review the transaction in the wallet before approving. The demo's local policy rules are not production authorization.\n\n### API foundation\n\nFrom the API directory, install dependencies and run the available checks:

```bash
cd apps/api
npm install
npm run typecheck
npm run test:identity
npm run test:policy
npm run test:wallet
npm run test:stellar
npm run test:signing
npm run test:xdr
npm run test:custody
```

To start the API locally, configure PostgreSQL and the variables in apps/api/.env.example, then run:

```bash
cd apps/api
npm run start:dev
```

The health endpoint is GET /v1/health. These commands describe the backend baseline. The browser demo is a separate app and does not yet call the API policy service. A clean-clone end-to-end run and successful live Testnet payment still require verification.

## Security principles

- AI model processes must not receive unrestricted private-key access.
- Signing must be isolated behind an independently enforced authorization boundary.
- Use least privilege, scoped agent permissions, organisation isolation and explicit approval thresholds.
- Enforce idempotency, spending limits, recipient allowlists, velocity controls and emergency revocation.
- Verify transaction intent before signing and independently verify ledger evidence after submission.
- Never commit secrets, private keys, seed phrases or production credentials.

## Full Orbit delivery checklist

- [x] Public source repository and project overview.
- [x] Stellar SDK dependency and Testnet gateway foundation.
- [x] Unsigned Stellar payment XDR construction.
- [x] XDR verification and custody execution-boundary foundations.
- [ ] Complete runnable agent-to-payment demo.
- [ ] Isolated Testnet signer integration or clearly disclosed user-controlled signing flow.
- [ ] Successful Stellar Testnet submission and independently verifiable transaction hash.
- [ ] One-command judge setup, configured backend test account/policy, and documented environment variables.
- [ ] Final submission README and optional demo video.

## Project status and evidence discipline

Only capabilities demonstrated by code, reproducible tests or independently verifiable network evidence should be described as complete. Architecture documents and interfaces are not proof of a deployed feature. No custody provider has been selected or integrated; no production custody, security certification, regulatory approval or Mainnet readiness is claimed.

**Axis Ledger Lab Ltd**  
Project: AION X  
Category: AI Agents · Financial Infrastructure · Blockchain Payments