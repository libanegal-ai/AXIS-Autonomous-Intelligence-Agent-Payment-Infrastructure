# AION X — Governed AI Agent Payments & Financial Infrastructure

> **Intelligence That Acts. Payments That Verify. Infrastructure That Scales.**

**Developer:** Axis Ledger Lab Ltd  
**Primary product thesis:** Agent Wallet with Real Limits  
**Initial network:** Stellar Testnet  
**Current demonstrated asset:** Native XLM  
**Project:** [DoraHacks — AION X](https://dorahacks.io/build/56947)  
**Repository:** [GitHub](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure)

---

## 1. Executive summary

AION X is building a governed financial execution layer for AI agents. It allows an agent to prepare a payment request while keeping authorization, wallet signing and settlement verification outside the agent's authority.

The central product idea is **Agent Wallet with Real Limits**: least-privilege agent credentials, deterministic policy enforcement, distinct human approval, wallet-owner signing and independently verifiable payment reconciliation.

**Core principle**

> AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

## 2. Problem and market need

Businesses are exploring AI agents for procurement, operations, treasury and digital commerce. Yet granting an autonomous system direct access to private keys or unrestricted payment authority creates material risks:

- Unauthorized or excessive spending.
- Compromised agent credentials and key exposure.
- Duplicate or replayed payment requests.
- Requester self-approval and weak separation of duties.
- Incomplete audit trails and unreliable reconciliation.

AION X addresses the control layer between an AI agent's request and the movement of funds.

## 3. Target users

- Finance and treasury teams evaluating agent-assisted workflows.
- Developers integrating AI agents with payment systems.
- Platforms that need scoped machine identities and enforceable payment permissions.
- Businesses seeking traceable, human-governed automation.

These are target segments, not evidence of signed customers or completed pilots.

## 4. Governed payment lifecycle

```text
Agent ID and scoped credential
        ↓
Payment intent creation
        ↓
Identity and permission validation
        ↓
Deterministic policy evaluation
        ↓
Distinct human approval
        ↓
Wallet-owner authorization
        ↓
Wallet signing and Stellar submission
        ↓
Horizon transaction + operation verification
        ↓
Application reconciliation and audit evidence
```

### Security boundary

An agent credential can create a payment intent only. It cannot approve a payment, link a wallet, reserve a transaction hash, sign, broadcast, reconcile or access wallet keys. Where distinct approval is required, the requester cannot approve their own request. Wallet-owner signing remains separate from agent identity and policy approval.

## 5. Product pillars

1. **AION Agent Wallet** — agent identity, scoped credentials, wallet connectivity and spending controls.
2. **AION Payment Infrastructure** — payment intent lifecycle, policy orchestration and network execution boundaries.
3. **AION Payments Intelligence** — transaction visibility, audit evidence, monitoring and reconciliation.
4. **AION Treasury & Cross-chain** — treasury workflows and future validated asset/network expansion.
5. **AION Trust & Security** — identity, least privilege, approval separation, key isolation and governance.

## 6. What is implemented and recorded

- NestJS API with Prisma/PostgreSQL persistence.
- Identity and organization access controls, MFA support and role-based permissions.
- Scoped agent-credential and payment-intent API path.
- Payment policy and distinct-approver checks.
- Idempotent payment authorization and append-only audit evidence.
- Reconciliation logic designed to validate transaction hash, success status, source, destination, native XLM asset, exact amount, operation count and expiry before recording execution.
- Automated unit and integration coverage for identity, agent credentials, policy, wallet, Stellar, signing, XDR and custody boundaries.
- PostgreSQL CI integration coverage for persisted payment intent, same-key idempotency, requester self-approval rejection, distinct human approval and audit-chain verification.
- Demo application using `@stellar/varial-sdk` `7.0.0`; API uses `@stellar/stellar-sdk` `17.5.0`.
- Prior recorded Render deployment, health, CORS and demo smoke checks. The latest deployment details in the runbook are historical observations from 29 December 2026, not a fresh live check.

Implementation and test claims should be checked against the referenced code, workflow runs and evidence records. A module test is not equivalent to a witnessed end-to-end payment.

## 7. Stellar Testnet payment evidence — reconciled 1 January 2027

The project owner reports **24 successful payments** in total. The count remains project-reported; only the earlier 12 are documented as Horizon-verified.

| Evidence category | Count | Qualification |
|---|---:|---|
| Earlier transactions | 12 | Independently verified against Horizon at `2026-12-29T18:23:00Z` |
| Additional payments reported on 31 Dec | 11 | Owner-reported |
| Recovered 31 Dec hashes (#16–#23) | 8 | Owner-supplied; fresh Horizon transaction and operation checks pending |
| Original 31 Dec records (#13–#15) | 3 | Exact source summaries and hashes still need restoration |
| Additional 1 Jan record (#24) | 1 | Owner-supplied 50 XLM summary; fresh Horizon check pending |
| **Reported aggregate** | **24** | **Only the original 12 are documented as Horizon-verified** |

The 12 earlier verified transactions total **3,143.0000000 XLM**. See the [payment register](../docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md) for the canonical numbering of records #16–#24 and the outstanding restoration of #13–#15. Older transaction-summary pages in this draft have conflicting record numbers and are not counted separately until reconciled.

**Interpretation:** these records support Testnet payment activity. They do not, by themselves, prove that AION X or an AI agent initiated the transfers, nor do they establish that every transaction passed through the complete governed application workflow.

- [Consolidated 12-transaction evidence](../AION-X-TESTNET-EVIDENCE.md)
- [24-payment register and recovery status](../docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md)
- [Testnet transaction evidence index](evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md)
- [Judge walkthrough](../AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)

## 8. Demo and hosting

- **Demo:** https://aion-x-full-orbit-demo.onrender.com
- **API:** https://aion-x-api-knbr.onrender.com
- **Health:** https://aion-x-api-knbr.onrender.com/v1/health
- **Hosting record:** [Render deployment documentation](RENDER-HOSTING-DEPLOYMENT.md)

The deployment URLs and status records are retained as project references. Do not treat dated deployment observations as proof of current live availability.

## 9. Open release-evidence gates

1. **Full governed live run:** one witnessed session connecting a real agent ID and payment intent to policy evaluation, distinct human approval, wallet-owner signing, Testnet broadcast, Horizon verification and application reconciliation.
2. **Judge reproducibility:** clean-clone and clean-browser walkthrough against the current deployed build, with the backend/local-demo policy boundary made explicit.
3. **Device evidence:** the project owner reports ten successful iPhone WalletConnect connection attempts. Full current-deployment desktop/mobile compatibility and return-to-app evidence remain to be documented.
4. **Payment evidence completion:** recover the two missing 31 December hashes and recheck transaction plus payment-operation details for all nine newer records.
5. **Customer validation:** documented interviews or a pilot with feedback and consent.
6. **Independent security review:** attach formal findings, remediation status and signed release approval. The project owner reports four independent reviewers are available; this summary does not treat that as completed certification or signed review evidence.

## 10. Network and roadmap boundaries

- Current demonstrated payment scope: Stellar Testnet and native XLM.
- USDC: future direction, subject to issuer, network, legal and technical validation.
- Soroban smart accounts, x402/MPP settlement, cross-chain treasury, Ethereum, Solana and Confidential Tokens: roadmap or research only.
- No Mainnet production capability, customer validation, regulatory approval, custody authorization, independent security certification or production readiness is claimed.

## 11. Core trust commitment

AION X is designed so that the AI agent is a requester, not a custodian or unilateral payment authority. Trusted policy services, a distinct human approver, the wallet owner and independent network evidence each retain separate responsibilities.

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**
