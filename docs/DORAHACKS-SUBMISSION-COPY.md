# AION X — DoraHacks Full Orbit Submission Copy

> Copy-paste-ready text aligned strictly with verified repository code, tests, and Stellar Horizon Testnet evidence as of `2026-12-29`.

## Tagline
Governed execution and verification infrastructure for **Agent Wallets with Real Limits** on Stellar Testnet.

## Short description
**AION X** (by Axis Ledger Lab Ltd — *not* the separate Stellar DeFi protocol named `AXIS`) solves the trust gap between AI agents that initiate payments and humans who remain accountable for funds.

Core principle: **AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

## Full Orbit '26 Mixtape Alignment
- **Primary track (`🟡 Medium`):** **Agent Wallet with Real Limits** — per-transaction, daily, and monthly caps; recipient and network allowlists; emergency freeze/unfreeze; sponsor non-self-approval; isolated XDR verification; and atomic Horizon reconciliation.
- **2026 ecosystem track (*Wider reach: Freighter → Varial*):** `apps/demo` builds with **`@stellar/varial-sdk` `7.0.0`** and **`@stellar/stellar-sdk` `17.5.0`**.
- **Explicitly not claimed yet (roadmap only):** live x402/MPP settlement, Soroban smart accounts, USDC/Mainnet, cross-chain treasury (CCTP/LayerZero/Axelar), Confidential Tokens, or customer/pilot revenue.

## Who it is for
- Engineering teams integrating tool-using AI agents that need to prepare payment requests without holding unrestricted private keys.
- Finance, treasury, and operations teams requiring deterministic spend limits, separate human approval, emergency freeze controls, and tamper-evident audit trails.

## What is built & verified today
- **Identity & access (`apps/api/src/identity/`):** session auth, encrypted TOTP MFA + recovery codes, RBAC guard, sliding-window auth rate limiting (`AuthRateLimiter`), and append-only SHA-256 hash-chained audit trail (`AuditService.recordInTransaction`) backed by a PostgreSQL UPDATE/DELETE trigger.
- **Policy & reconciliation (`apps/api/src/financial-policy/`):** deterministic spend-policy engine with max 7-decimal Stellar precision, distinct human approval (requester cannot self-approve), emergency freeze/unfreeze, idempotency, and Horizon Testnet reconciliation matching Horizon's 7-decimal amount format (`toFixed(7)`).
- **Signing & custody boundaries (`apps/api/src/signing/`, `src/stellar/`, `src/wallet/`):** fail-closed envelope binding, independent XDR parsing/verification, and external custody-provider contract (zero private keys in the API process).
- **Web demo (`apps/demo/`):** Vite + TypeScript + `@stellar/varial-sdk` `7.0.0`.
- **On-chain Stellar Testnet evidence:** **12 / 12** complete 64-character hashes independently verified `successful: true` on `horizon-testnet.stellar.org` (`2026-12-29T18:23:00Z`), totalling **3,143.0000000 XLM** native transfers.
- **Dependency security:** `apps/api` reports **`0 vulnerabilities`**; `apps/demo` reports **`0 high`** (2 moderate in `semver` via `@stellar/varial-sdk`, pending upstream fix).

## Live links & quick run
- **Repository:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **Live Full Orbit Demo:** https://aion-x-full-orbit.onrender.com (HTTP 200 checked `2026-12-29T18:22Z`)
- **API Health:** https://aion-x-api-knbr.onrender.com/v1/health (HTTP 200 `{"status":"ok","service":"aion-x-api"}`)
- **One-command local demo:** `cd apps/demo && npm ci && npm run dev`
- **Full API/Judge instructions:** see `AGENTS.md` and `README.md` (`## How to run`).

## Honest limitations
- Stellar Testnet and native XLM only.
- The 12 verified Testnet transfers prove successful on-chain settlement; a single witnessed end-to-end agent-intent → policy → approval → wallet-sign → Horizon reconciliation video/session remains a release gate.
- Desktop and mobile wallet compatibility matrix (including WalletConnect return-to-app), customer validation interviews/pilots, and a signed independent security review are not yet claimed.
