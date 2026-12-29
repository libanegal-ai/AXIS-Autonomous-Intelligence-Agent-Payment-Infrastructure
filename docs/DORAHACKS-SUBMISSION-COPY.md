# AION X — DoraHacks Submission Copy

**Project title:** AION X — Governed AI Agent Payments on Stellar  
**Short tagline:** AI may initiate. Policies authorize. Wallet owners sign. Stellar verifies.  
**Builder:** Axis Ledger Lab Ltd  
**Category:** AI Agents · Payments · Financial Infrastructure  
**Network:** Stellar Testnet  
**Asset in current demo:** Native XLM

## Short description

AION X is an AI Agent Wallet and Payment Infrastructure prototype that lets organisations give software agents tightly scoped permission to request Stellar payments without giving those agents authority to approve, sign, broadcast or access wallet keys. Server-side payment policies and a separate authorised human govern each request; the wallet owner signs locally, and AION X independently checks the resulting transaction against Stellar Horizon.

## Full project description

AI agents can now initiate increasingly important workflows, but giving an agent unrestricted wallet access creates serious financial-authority and accountability risks. AION X addresses this by separating payment initiation from payment authorization and execution.

An organisation OWNER/ADMIN creates an agent, activates it and issues a short-lived credential with the single `payments:intents:create` permission. The agent uses that credential to create a payment intent bound to its organisation and agent identity. The API checks credential validity, agent state, organisation membership, rate limits, idempotency and payment policy. The sponsoring requester cannot approve their own request. A separate authorised human approves it, and the linked wallet owner reviews and signs the exact transaction locally. AION X reserves the transaction hash before broadcast and independently reconciles the transaction and matching payment operation through Stellar Horizon.

**The agent can request a payment only. It cannot approve, link wallets, sign, broadcast, reconcile or access private keys.** AION X does not receive the user's wallet secret.

## What is implemented in the current candidate

- Organisation-scoped agent creation and lifecycle controls; new agents start PAUSED.
- Explicit permission grant and short-lived credential issuance; token is shown once and credential listings expose metadata only.
- Credential expiry, revocation, agent/organisation binding and rate limiting.
- Agent-originated payment-intent API and browser-demo flow.
- Server-side payment policy checks and distinct human approval; requester self-approval is blocked.
- SEP-53 wallet identity linking and human wallet-owner signing.
- Exact signed transaction-hash reservation before broadcast.
- Stellar Testnet Horizon reconciliation of the transaction and matching native-XLM payment operation.
- PostgreSQL-backed integration tests and automated GitHub Actions validation.

## Product pillars

1. AION Agent Wallet — agent identity, permissions and human-controlled wallet access.
2. AION Payment Infrastructure — governed payment requests and Stellar Testnet settlement verification.
3. AION Payments Intelligence — payment and audit visibility; advanced analytics remain roadmap work.
4. AION Treasury & Cross-chain — early financial data foundations; cross-chain settlement is not implemented.
5. AION Trust & Security — identity, least privilege, approval separation and audit controls; independent security review remains outstanding.

## Technology

- TypeScript, React and Vite browser demo.
- Node.js and NestJS API.
- Prisma ORM and PostgreSQL.
- Stellar SDK, Stellar Testnet and Horizon.
- Varial/Stellar wallet integration, including SEP-53 wallet identity proof.
- GitHub Actions for API, PostgreSQL integration and browser build validation.
- Render is the selected hosting direction.

## Current implementation and evidence status

The current implementation candidate is `feat/aion-x-module-dashboard-shell` at commit `a586f41a72e10051410381e9f79f8a8bd5dc553d`. Its implementation PR [#48](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48) is still Draft and unmerged. All three exact-candidate workflows passed:

- [API identity checks](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505741)
- [Browser demo build](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505642)
- [Full AION X validation, including isolated PostgreSQL integration and staging runtime checks](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52219505623)

The project owner reports **10 successful Stellar Testnet transactions**, and the evidence tracker now lists the exact ten hashes as **10/10**. The records are based on owner-supplied and repository explorer summaries; not all ten have been freshly rechecked against Horizon. A separate successful transaction is retained as supplemental evidence outside the ten-count. These transfers demonstrate Testnet activity only and do not prove that AION X originated payments through its governed agent workflow.

## Current scope and limitations

- Stellar Testnet and native XLM only.
- No Mainnet, production stablecoin, cross-chain settlement or real-money custody support is claimed.
- Agents do not sign or autonomously move funds.
- A witnessed clean-clone, agent-originated payment through every governance step is still required.
- The project owner reports 10 successful iPhone wallet connections; desktop compatibility and independently reviewable device evidence remain outstanding.
- Customer discovery/usability validation and independent security review remain outstanding.
- This is a prototype, not a production payment service or audited financial product.

## Links

- **GitHub repository:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **Implementation candidate PR:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48
- **Stellar Hacks: Full Orbit:** https://dorahacks.io/hackathon/stellar-hacks-full-orbit
- **Project build page:** https://dorahacks.io/build/56947

## Judge demonstration sequence

Agent identity → short-lived credential → payment intent → server-side policy → distinct human approval → wallet-owner signature → pre-broadcast hash reservation → Stellar Testnet submission → independent Horizon reconciliation.

**Honest status:** automated validation passed for the candidate commit, but the live end-to-end judge walkthrough and external assurance gates are not yet complete. No score, customer adoption, security audit or production readiness is claimed.
