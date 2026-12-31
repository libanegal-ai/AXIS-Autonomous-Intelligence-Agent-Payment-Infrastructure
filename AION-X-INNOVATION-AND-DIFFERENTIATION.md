# AION X — Innovation & Differentiation Evidence

**Hackathon:** Stellar Hacks: Full Orbit 2026  
**Product:** AION X — Governed AI Agent Wallet & Payment Infrastructure  
**Network scope:** Stellar Testnet, native XLM  
**Evidence status:** Architecture and automated-test evidence are documented below. A witnessed live agent-originated end-to-end payment remains an open proof gate.

## 1. Innovation thesis

AION X is not designed as an AI agent that holds a wallet key and sends money autonomously. It introduces a governed execution model in which an agent may request a payment, but cannot authorize or execute that payment itself.

> **AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

The innovation is the separation and binding of financial authority across distinct actors and independently verifiable stages.

## 2. What is differentiated

### A. Least-privilege agent identity

- Agents are created in a paused state and can be activated, paused or revoked by an authorized organization administrator.
- Agent credentials are opaque bearer secrets; only credential hashes are persisted.
- Credentials are scoped to an organization, expire, can be revoked, and are rate-limited.
- An agent credential can create a payment intent only. It cannot approve, link a wallet, sign, submit/broadcast, reconcile or access wallet keys.

**Why it matters:** the AI process is not a financial signing authority. Compromise of an agent credential should not grant the ability to move funds.

### B. Issuer-separated human approval

- The system records which credential originated an agent payment intent.
- The human who issued that credential is barred from approving or rejecting the resulting intent.
- A different authorized human must make the approval decision.
- Human requester self-approval protection is also preserved.

**Why it matters:** approval is not a rubber stamp by the same person who delegated the agent's authority. The system enforces separation in the persisted workflow, rather than relying only on a UI convention.

### C. Policy-gated, wallet-owner execution

- Organization financial policy evaluates transaction and spending constraints before execution.
- The wallet owner signs locally; the API does not hold or use the wallet's private key.
- The API verifies the signed Stellar XDR against the approved authorization details and transaction constraints before submitting the already-signed envelope.
- The API does not create a signature on behalf of the wallet owner.

**Why it matters:** agent intent, policy authorization and cryptographic consent are separate controls. Passing one stage does not bypass the next.

### D. Exact-transaction reservation and fail-closed recovery

- The execution hardening reserves the exact verified transaction hash before Horizon submission.
- Concurrent attempts using a different signed transaction for the same authorization are blocked.
- Retries are bound to the reserved/executed hash.
- Uncertain submissions remain fail-closed and reconciliation is limited to the reserved hash.
- Delayed reconciliation after authorization expiry is allowed only for a hash reserved while the authorization was valid.

**Why it matters:** the system is designed to prevent an ambiguous network response from becoming permission to substitute a different payment.

### E. Independent verification and tamper-evident evidence

- Stellar Horizon is used as an independent source to verify on-chain transaction status.
- Audit events are hash-chained, and the database enforces append-only behavior through a trigger.
- Authorized users can inspect audit history and verify chain integrity.
- PostgreSQL integration tests cover governed-payment behavior and concurrent reservation cases.

**Why it matters:** the system does not treat an agent's claim or its own API response as sufficient proof that a payment settled.

## 3. Authority model

| Stage | Responsible authority | Explicitly cannot do |
|---|---|---|
| Initiate | Agent credential | Approve, sign, submit, reconcile, access keys |
| Evaluate | Deterministic organization policy | Sign or move funds |
| Approve/reject | Different authorized human | Approve own agent-originated request when they issued its credential |
| Sign | Wallet owner in wallet | Delegate private key to the API |
| Submit | API execution boundary | Sign; it submits only the verified wallet-signed envelope |
| Verify/reconcile | Stellar Horizon plus reconciliation service | Trust an unverified agent assertion |

The design goal is not to remove human accountability. It is to let AI initiate bounded work while preserving policy, independent human authorization, wallet-owner consent and verifiable settlement.

## 4. Evidence map

| Innovation claim | Repository evidence | Status / limitation |
|---|---|---|
| Agent lifecycle and organization scoping | PR #78 | Open PR; not merged to `main` |
| Least-privilege credentials, issuer separation, intent and Operations Console | PR #81 | Open PR; CI passed on the documented head; not merged to `main` |
| Wallet-signed Stellar Testnet execution | PR #80, ported into PR #81 | Original PR is superseded; consolidated implementation is in open PR #81 |
| Exact-hash reservation and fail-closed reconciliation | PR #82 | Open PR; CI passed; not merged to `main` |
| 12 independently Horizon-checked native-XLM Testnet transfers | Full Orbit evidence pack and merged PR #72 | On-chain transfers are evidence of Stellar execution, not proof that those transfers originated from the agent workflow |
| Full agent-to-Horizon live workflow | End-to-end acceptance runbook | Still requires one witnessed live demonstration with correlated intent, approval, signature, transaction hash and reconciliation evidence |

### CI evidence

- PR #81 API CI: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52846869864
- PR #81 Demo CI: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52846869962
- PR #82 API/security CI: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52851679034
- Consolidated Full Orbit integration PR #72: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/72

## 5. What is implemented versus future work

**Current implemented scope evidenced in the repository:** Stellar Testnet, native XLM, agent lifecycle and credential model, payment intents, policy and distinct-human approval path, wallet-owner-signed XDR verification, Testnet submission/reconciliation components, audit integrity and PostgreSQL-backed tests. Some of the newest agent/execution implementation remains in open stacked PRs and must not be described as merged or deployed until those gates are completed.

**Not claimed as live capability:** Stellar Mainnet, USDC settlement, cross-chain execution, Soroban smart-account execution, x402/MPP settlement, autonomous custody, or a completed witnessed agent-originated end-to-end payment.

## 6. Judge demonstration: the innovation test

A judge should be able to verify these negative-authority tests as well as the happy path:

1. An agent credential creates a payment intent successfully.
2. The same credential cannot approve, sign, execute, broadcast or reconcile it.
3. The human who issued that credential cannot approve that intent.
4. A different authorized human can approve or reject it.
5. A wallet owner signs the exact approved transaction locally.
6. Altering the destination, amount, network, expiry, fee or reserved transaction hash causes verification to fail.
7. A concurrent attempt with a different transaction hash is rejected.
8. The submitted transaction is independently found on Stellar Testnet Horizon and reconciled into the audit trail.

**Acceptance evidence required:** one correlated demonstration recording or judge walkthrough, API/audit event IDs, approved intent details, wallet-signed transaction hash, Horizon transaction URL and final reconciliation state.

## 7. Innovation assessment framing

AION X's strongest innovation claim is its **authority-separated agent payment architecture**: least-privilege agent credentials, issuer-separated human approval, policy-gated wallet-owner signing, exact-hash execution controls and independent ledger verification form one governed financial workflow.

This is a product differentiation argument supported by implementation and test evidence. It is **not** a claim that no other product has similar features, nor a substitute for a comparative market study or the outstanding live end-to-end demonstration.
