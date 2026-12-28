# AION X — Canonical Product Strategy & DoraHacks Alignment

**Document ID:** AION-STR-001  
**Version:** 1.0  
**Date:** 28 December 2026  
**Status:** Canonical product direction; implementation status remains evidence-dependent  
**Owner / Developer:** Axis Ledger Lab Ltd

---

## 1. Official positioning

**AION X — Governed AI Agent Payments & Financial Infrastructure**

**Tagline:** Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

AION X is a financial infrastructure initiative designed to connect AI agents, human authorization, digital wallets and verifiable blockchain payment workflows. Its primary product direction is an **Agent Wallet with Real Limits**: agents may prepare and coordinate payment requests, while enforceable policies and human-controlled authorization govern whether funds can move.

AION X is broader than a standalone wallet concept, but the agent-wallet payment workflow is its product centre of gravity. The platform must be delivered as a sequence of working, verifiable capabilities rather than as an assertion that every future capability already exists.

**Foundational rule:** AI may propose. Policies must authorize. The wallet owner controls signing. Independent evidence must verify.

## 2. Five official product pillars

### Pillar 1 — AION Agent Wallet

Purpose: provide the controlled wallet and agent-permission foundation.

Target capabilities:
- Agent identity and scoped permissions.
- Wallet connection and ownership verification.
- Per-transaction and daily spending limits.
- Approved-recipient / merchant allowlists.
- Human approval rules and emergency revocation.
- A signing boundary that keeps private keys outside AI model processes.

### Pillar 2 — AION Payment Infrastructure

Purpose: coordinate payment requests and verifiable settlement.

Target capabilities:
- Payment intent creation and lifecycle management.
- Stellar network integration, initially on Testnet.
- Transaction submission and independent verification.
- Idempotency, status tracking and reconciliation.
- Future x402 and MPP protocol adapters, subject to implementation and validation.

### Pillar 3 — AION Payments Intelligence

Purpose: make payment activity observable and auditable.

Target capabilities:
- Payment activity dashboard and transaction indexing.
- Status, volume and operational analytics.
- Audit trails and evidence records.
- Monitoring of failed, delayed and unreconciled payments.
- Future indexing of x402 / MPP payment activity after those integrations exist.

### Pillar 4 — AION Treasury & Cross-chain

Purpose: extend governed payment controls to organisational treasury workflows.

Target capabilities:
- Treasury views, budgets and payment controls.
- Stablecoin workflows after asset/network/issuer validation.
- Cross-chain treasury orchestration as a future research and delivery direction.
- Any CCTP, LayerZero, Axelar or other bridge integration must be separately implemented, reviewed and verified.

### Pillar 5 — AION Trust & Security

Purpose: enforce trust boundaries across identity, policy, signing and evidence.

Target capabilities:
- Authentication, authorization and tenant isolation.
- Deterministic, versioned policy evaluation.
- Risk checks, audit evidence and operational monitoring.
- Key isolation, least privilege, replay protection and emergency controls.
- Security review and compliance evidence workflows without implying certification or regulatory approval.

## 3. DoraHacks Inspiration Ideas alignment

The DoraHacks Inspiration Ideas are prompts, not mandatory requirements. AION X uses them as a product-planning map, not as a claim that every listed feature is implemented.

| DoraHacks level / idea | AION X relationship | Delivery classification |
|---|---|---|
| Mild — Price guard | Trust and risk controls; oracle median/staleness guard is not currently claimed | Optional future capability |
| Mild — Deposit from any chain | Cross-chain treasury direction | Future; CCTP integration not claimed |
| Mild — No seed phrase, no fees | Wallet access and simpler onboarding direction | Future; passkey smart accounts and sponsored transactions not claimed |
| Mild — Paid API via x402 | Developer and payment infrastructure | Future; x402 settlement not claimed |
| Mild — Name it and prove it | Verification and provenance principles | Future; Stellar Registry publication not claimed |
| Medium — Agent wallet with real limits | Primary product alignment | Core target; spending limits and merchant allowlists must be proven in code before being called implemented |
| Medium — Checkout for the CLI | Developer integration direction | Future; CLI plugin not claimed |
| Medium — Tokenized assets | Treasury and financial infrastructure adjacency | Future; lending/exit integrations not claimed |
| Medium — Agent payments dashboard | AION Payments Intelligence | Product direction; x402/MPP indexing not claimed |
| Medium — Yield router | Treasury adjacency | Future; yield routing not claimed |
| Spicy — Quantum-safe account | Advanced security research | Future; ML-DSA support not claimed |
| Spicy — Confidential token wallet | Privacy/security research adjacency | Future; confidential-token client not claimed |
| Spicy — One update, whole fleet | Contract operations research | Not in current committed scope |
| Spicy — Million deposit addresses | Deposit/account infrastructure research | Not in current committed scope |
| Wild — New market / options / collateral stablecoin | Broader financial infrastructure adjacency | Not in current committed scope |
| Wild — Pay per token | Agent payments and MPP direction | Future; streaming micropayments not claimed |
| Wild — Cross-chain treasury agent | AION Treasury & Cross-chain | Long-term direction; cross-chain execution not claimed |

The **primary competition alignment is Medium: Agent wallet with real limits**. The other levels describe optional extensions and staged research, not MVP acceptance requirements.

## 4. Delivery roadmap by DoraHacks level

### 🟢 Mild — establish reliable foundations
- Wallet connection and ownership proof.
- Stellar Testnet payment preparation, signing through a human-controlled wallet and independent transaction verification.
- Clear transaction status and evidence records.
- Developer quickstart and repeatable local test instructions.

### 🟡 Medium — deliver the core product
- Agent-originated payment intents.
- Deterministic policy engine.
- Enforceable per-transaction and daily spending limits.
- Merchant / recipient allowlists.
- Human approval bound to exact payment parameters.
- Wallet-owner signing and independent Stellar verification.
- Audit trail and payment dashboard.
- End-to-end tests proving the complete workflow.

### 🟠 Spicy — strengthen security and scale
- Advanced signing and account-security research.
- Stronger risk scoring and operational monitoring.
- More sophisticated payment indexing and privacy controls.
- Contract or account innovations only where they solve a validated product need.

### 🔴 Wild — expand the financial network
- Cross-chain treasury orchestration.
- Governed CCTP / LayerZero / Axelar workflows, subject to independent security and legal review.
- Streaming or per-token AI inference payments over MPP.
- New financial markets only with robust oracle, liquidity, risk and compliance design.

## 5. Implementation truth and evidence discipline

The following distinctions are mandatory in all project materials:

**Evidence-backed today (based on repository records and reported test evidence):**
- AION X repository contains API, identity and wallet-linking implementation work.
- CI has exercised API builds, identity checks, database migrations and PostgreSQL-backed integration tests in isolated CI infrastructure.
- Human-controlled Stellar Testnet payment demonstrations have been recorded. The repository's evidence index currently publishes six exact transaction hashes; entries transcribed from owner-provided records are explicitly labelled owner-reported. The project owner reports seven successful transfers in total. The seventh exact hash is intentionally excluded from this update.
- Wallet identity linking is not the same as payment authorization or permission to spend.

**Not to be represented as complete without new implementation and verification:**
- End-to-end autonomous agent-to-payment execution.
- Enforced daily spending limits and merchant allowlists.
- Complete policy-to-approval-to-signing orchestration.
- x402 or MPP settlement, CLI checkout or payment indexing.
- Cross-chain transfers or treasury execution.
- Passkey smart accounts, sponsored transactions or quantum-safe accounts.
- Production readiness, independent security approval, certification or regulatory authorization.

Successful human-signed Testnet transfers demonstrate blockchain payment capability. They do not, by themselves, prove that an AI agent initiated and completed a policy-governed payment workflow.

## 6. Architecture relationship

The existing twelve-layer logical architecture and proposed product surfaces remain supporting engineering structures. They do not compete with or replace the five official product pillars.

Implementation should continue to favour a modular monolith with explicit security boundaries until scale and operational evidence justify service separation. The core payment lifecycle remains:

`Agent request → identity/permission check → policy evaluation → human approval when required → wallet-owner signing → network submission → independent verification → ledger reconciliation → audit evidence`

AI agents must not receive raw private keys or unrestricted signing authority. Approval must bind to the exact recipient, asset, amount, network, expiry and policy version. A changed payment request requires a fresh authorization.

## 7. Product and competition communication

Use this order in project summaries, technical documents and investor materials:

1. Lead with **Governed AI Agent Payments & Financial Infrastructure**.
2. Identify **Agent Wallet with Real Limits** as the primary product direction.
3. Explain the five official pillars.
4. Show what is implemented and independently verifiable.
5. Label all roadmap items as proposed, planned or under validation.
6. Never imply DoraHacks endorses AION X or that inspiration ideas are judging requirements.

The existing hackathon submission is not changed by this strategy document. Any update to the submitted DoraHacks entry requires a separate explicit decision and must remain truthful to the submitted build.

## 8. Ownership and status

**Organisation:** Axis Ledger Lab Ltd  
**Project:** AION X  
**Category:** AI Agents · Financial Infrastructure · Blockchain Payments  
**Initial network:** Stellar Testnet

This document establishes the canonical product framework. It does not certify implementation, security, legal compliance, custody status or production readiness.
