# AION X — Human-Approved Payments for AI Agents on Stellar

## Problem

Allowing an AI agent to spend money without enforceable limits, authorization, or accountability creates financial and security risks.

## Approach

AION X is governed payment infrastructure for AI agents:

`Agent Payment Request → Policy Validation → Distinct Human Approval → Wallet-Owner Signing → Stellar Execution → Horizon Verification → Reconciliation`

An agent may initiate a payment request, but its credential does not grant authority to approve payments, sign transactions, broadcast transactions, reconcile ledger entries, or access wallet keys.

## For

Finance and treasury teams at businesses experimenting with AI agents that need controlled, auditable payment operations.

## Working and evidenced

- NestJS API with Prisma/PostgreSQL persistence, identity and organization access controls, MFA support, payment policy enforcement, distinct-approver checks, idempotent payment authorization and append-only audit evidence.
- PostgreSQL CI integration test covers persisted payment intent, same-key idempotency, requester self-approval rejection, distinct human approval and audit-chain verification.
- Reconciliation service validates the Stellar Testnet transaction against the authorization: transaction hash, success flag, source account, destination, native XLM asset, exact amount, operation count and expiry; it then records execution and an audit event atomically.
- Unit tests cover reconciliation mismatches, expired/unauthorized requests, replay/idempotency and conditional execution.
- GitHub Actions evidence previously recorded successful API identity/policy/security tests, PostgreSQL integration/migration checks, demo build and Render live health/demo/CORS smoke checks. See the linked Actions runs in the root README.
- Render API and Full Orbit demo are recorded as live in the deployment runbook. The API startup applied seven Prisma migrations; direct SQL inspection recorded 17 application tables and no incomplete migrations.
- The project owner reports **23 successful Stellar Testnet native XLM payments**. The original **12 / 12** are documented with complete hashes and reported Horizon-verified status, totalling **3,143.0000000 XLM**. Eight additional 31 December transaction summaries (#16–#23) have been recovered and indexed; exact source records #13–#15 still need restoration before the full 23 can be published as individually hash-complete and independently re-verified. See the [23-payment register](../docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md), [canonical evidence](../AION-X-TESTNET-EVIDENCE.md) and [original 12-payment index](../docs/evidence/AION-X-12-TESTNET-TRANSACTIONS.md).

## Not yet demonstrated / remaining release gates

- A witnessed, current, single-session run linking a real agent ID and payment intent to policy evaluation, a distinct human approval, wallet-owner signature, Testnet broadcast, Horizon verification and application reconciliation.
- A clean-clone, clean-browser judge walkthrough against the currently deployed build, including proof that the UI uses the authenticated backend rather than its explicitly labelled local-demo policy path.
- Desktop and mobile wallet compatibility evidence on the current deployment, including a complete WalletConnect return-to-app flow.
- Signed findings from the four independent reviewers the project owner reports have completed review. Their findings are not yet attached as formal GitHub review submissions in the release evidence.
- Customer interviews or a pilot with documented feedback and consent.

## Demo and evidence

- **Full Orbit Render demo:** https://aion-x-full-orbit-demo.onrender.com
- **API health:** https://aion-x-api-knbr.onrender.com/v1/health
- **Code:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **DoraHacks:** https://dorahacks.io/build/56947
- **Testnet evidence:** [23 project-reported payments; 12 previously Horizon-verified and 8 additional summaries recovered](../docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md)
- **Judge walkthrough:** [AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md](../AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md)

## Network and security scope

- Stellar Testnet and native XLM only for the current demonstrated payment path.
- Testnet transfers do not by themselves prove that the AION X application or an AI agent initiated them, nor do they prove the complete governed workflow.
- The demo UI labels its browser-local policy path as a local demo and not a production authorization service.
- No Mainnet production capability, customer validation, independent security certification, regulatory approval or production readiness is claimed.

## Core principle

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**
