# AION X — Human-Approved Payments for AI Agents on Stellar

## Problem

Allowing an AI agent to spend money without enforceable limits, authorization, or accountability creates financial and security risks.

## Approach

AION X is designed around a governed payment workflow:

`Agent Payment Request → Policy Validation → Distinct Human Approval → Wallet-Owner Signing → Stellar Execution → Horizon Verification → Reconciliation`

An agent may initiate a payment request, but its credential does not grant authority to approve payments, sign transactions, broadcast transactions, reconcile ledger entries, or access wallet keys.

## For

Finance and treasury teams at businesses experimenting with AI agents that need controlled, auditable payment operations.

## Working today

- The repository contains the AION X backend and governed-payment architecture.
- Automated PostgreSQL integration and policy-boundary tests have previously been reported passing in CI. This is CI evidence, not proof of a live Render database migration.
- Successful Stellar Testnet payment transactions have been reported and documented in the repository evidence pack.
- Render PostgreSQL and API infrastructure have been provisioned.

## Not finished / not yet verified end-to-end

- A complete live demonstration of the agent-to-reconciliation workflow on the currently deployed application.
- Live Render database migrations and persistence verification.
- A clean-clone, judge-ready walkthrough.
- Independent security review and release approval.

## Demo and evidence

- **Demo:** https://aion-x-demo.onrender.com — deployment URL and current live functionality must be confirmed before judging.
- **Video:** Not yet published.
- **Tested application commit:** Not yet confirmed for the current public deployment. Do not treat a documentation commit or branch head as proof of the deployed application version.
- **Code:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **Testnet evidence:** [Consolidated Stellar Testnet evidence](../AION-X-TESTNET-EVIDENCE.md)

## Network and security scope

- Stellar Testnet only; native XLM demonstration.
- No independent security review has been completed.
- Testnet transfers do not by themselves prove that the AION X application or an AI agent initiated them, nor do they prove the complete governed workflow.
- No production readiness, certification, or regulatory approval is claimed.

## Core principle

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**
