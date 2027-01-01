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
- The repository includes an independent Stellar XDR verifier that checks the Testnet network, source, single payment operation, destination, asset, amount, fee, time bounds, memo and absence of unexpected signatures.
- The browser demo asks the connected Varial wallet to sign, checks the returned signed XDR against the payment intent, submits it to Stellar Testnet from the browser, reads the transaction and operation back from Horizon, then requests API reconciliation.
- A fail-closed execution coordinator defines typed custody, signed-envelope verification and broadcaster boundaries. It refuses to call custody or broadcast for an inactive authorization or invalid unsigned XDR.
- The coordinator's concrete custody and broadcaster adapters are absent, and the browser demo does not route through that API coordinator. The demo's browser path is implemented, but a witnessed live run remains unverified.

**Why it matters:** the design keeps agent intent and policy authorization separate from the cryptographic consent boundary. The browser path provides wallet-owner signing and Horizon read-back; API-side XDR/custody verification before broadcast remains incomplete.

### D. Time-bound reconciliation and replay resistance

- Reconciliation accepts only an authorized, source-bound Stellar Testnet native-XLM payment and checks Horizon transaction time against the authorization's creation and expiry window.
- It rechecks expiry after Horizon responds and uses a conditional database update that requires the authorization to remain unexpired, authorized and not already linked to a transaction hash.
- The transaction hash has a database uniqueness constraint; matching retries after successful reconciliation are idempotent, while competing or previously consumed authorizations fail closed.
- These controls protect reconciliation against replay of an older matching payment and expiry races.
- The current `main` path does **not** reserve a transaction hash before broadcast and does not claim recovery from an ambiguous broadcast response.

**Why it matters:** a historical payment cannot be reused as evidence for a later authorization, and an authorization that expires during verification cannot be marked executed.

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
| Sign | Wallet owner in the browser demo through Varial | Delegate private key to the API |
| Submit | Browser submits the wallet-signed Testnet envelope to Horizon; API custody adapters are not included | Claim that the API coordinator performs the browser demo's broadcast |
| Verify/reconcile | Stellar Horizon plus reconciliation service | Trust an unverified agent assertion |

The design goal is not to remove human accountability. It is to let AI initiate bounded work while preserving policy, independent human authorization, wallet-owner consent and verifiable settlement.

## 4. Evidence map

| Innovation claim | Repository evidence | Status / limitation |
|---|---|---|
| Least-privilege machine-agent credential | `apps/api/src/identity/agent-credential.service.ts`, `agent-credential.controller.ts`; `agent-credential.service.spec.ts` | On `main`: one-time secret return, hash-at-rest, activation, expiry, revocation and `payment_intents:create` scope are tested. Rate limiting is process-local, not distributed. |
| Agent identity and issuer separation | `agent-credential.controller.ts` passes the credential's organization, agent and issuer identity into intent creation; `financial-policy.service.ts` rejects requester self-approval | On `main`: intent creator identity is derived from credential data and the requester cannot approve. Unit and PostgreSQL tests cover the underlying checks; the full credential-to-approval journey is not a witnessed live run. |
| Deterministic financial policy | `apps/api/src/financial-policy/policy-engine.ts`, `financial-policy.service.ts`; `financial-policy.service.spec.ts`, `governed-payment.postgres.integration.spec.ts` | On `main`: transaction/daily/monthly limits, allowlists, approval threshold, emergency freeze and distinct approval are covered by tests. |
| Exact Stellar Testnet XDR validation | `apps/api/src/signing/stellar-xdr-verifier.ts`, `stellar-xdr-verifier.spec.ts`; browser checks in `apps/demo/src/main.ts` | On `main`: API verifier tests reject network, source, operation, destination, asset, amount, fee, time-bound, memo and signature mismatches. Browser separately validates the wallet-returned XDR before its direct Horizon submission; the API verifier is not wired into that browser broadcast. |
| Fail-closed custody orchestration boundary | `apps/api/src/signing/testnet-execution-coordinator.ts`, `testnet-execution-coordinator.spec.ts` | On `main`: tests show invalid/inactive requests do not call signer or broadcaster. Concrete API custody and broadcaster adapters are absent; the browser demo has a separate direct-to-Horizon flow. |
| Horizon reconciliation and replay/expiry checks | `apps/api/src/financial-policy/testnet-payment-reconciliation.service.ts`, `testnet-payment-reconciliation.service.spec.ts` | On `main`: transaction timestamp window, post-Horizon expiry, atomic conditional update, hash uniqueness and idempotent same-hash behavior are covered. It does not provide pre-broadcast hash reservation. |
| Hash-chained, append-only audit | `apps/api/src/identity/audit.service.ts`, Prisma audit migration and PostgreSQL CI workflow | On `main`: application and database-trigger behavior are tested, including rollback when audit persistence fails. |
| Stellar Testnet payment activity | `AION-X-TESTNET-EVIDENCE.md`, `docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md` | The repository documents 12 earlier Horizon checks. Additional records include owner-provided explorer screenshots and remain subject to fresh transaction/operation API checks. Transfers alone do not prove AION X originated them. |
| PostgreSQL governed-agent integration path | `apps/api/src/integration/governed-payment.postgres.integration.spec.ts` — “exercises agent credential through policy, human approval and Horizon reconciliation” | Test covers credential-derived issuer/agent, verified wallet link, policy-created intent, issuer self-approval rejection, distinct approval, persisted `EXECUTED` and audit chain. Horizon is stubbed; no real transaction, wallet signing or broadcast occurs in this test. |
| Full live agent-to-Horizon governed payment | `apps/demo/src/main.ts`, `AION-X-END-TO-END-WORKFLOW-AND-WORKING-PRODUCT-ACCEPTANCE.md`, `AION-X-WORKING-PRODUCT-JUDGE-RUNBOOK.md` | Browser and API paths are implemented, and a PostgreSQL test covers the agent credential through Horizon-stubbed reconciliation. Still needs one witnessed run with a real wallet signature, Testnet broadcast, fresh Horizon read-back and correlated persisted reconciliation. |

### Reproducible checks

From `apps/api`, after installing the lockfile dependencies and generating Prisma Client:

```bash
npm run typecheck
npm run test:identity
npm run test:policy
npm run test:signing
npm run test:xdr
npm run test:custody
npm run test:integration
```

`test:integration` skips PostgreSQL cases when `DATABASE_URL` is unset. To exercise them, use a disposable PostgreSQL database, apply the checked-in Prisma migrations, then run the test suite as described in `AGENTS.md`; do not use a shared or production database. GitHub Actions workflow definitions are `.github/workflows/aion-api-identity.yml` and `.github/workflows/full-orbit-demo.yml`. The governed-agent integration test calls the runtime controller and real PostgreSQL-backed policy, approval and reconciliation services; only the Horizon HTTP boundary is stubbed. A passing test validates those code paths, not a real Stellar payment or live end-to-end wallet execution.

## 5. What is implemented versus future work

**Implemented on `main` and supported by repository tests:** agent credential lifecycle and payment-intent-only scope; organization-bound intent creation; financial policy and requester/approver separation; a browser demo that signs through Varial, submits directly to Testnet Horizon and reads back ledger evidence; Testnet XDR validation; a fail-closed typed execution coordinator boundary; Horizon-based API reconciliation with transaction-window replay checks; and tamper-evident audit records. A PostgreSQL test covers the credential-to-reconciliation backend path with Horizon stubbed. This describes source and tests, not a witnessed live payment or verified current deployment.

**Not claimed as integrated/live capability:** API coordinator custody signing/broadcast adapters; a witnessed end-to-end agent-originated payment; Stellar Mainnet, USDC settlement, cross-chain execution, Soroban smart-account execution, x402/MPP settlement, autonomous custody, or production readiness.

## 6. Judge demonstration: the innovation test

A judge can reproduce the implemented negative-authority and transaction-validation evidence from the tests above:

1. Credential tests verify one-time secret return, hash-at-rest, activation, expiry, revocation and scope enforcement.
2. Financial-policy tests verify spending controls, allowlists, emergency freeze and requester self-approval rejection.
3. XDR-verifier tests reject changes to source, destination, asset, amount, network, fee and time bounds.
4. Coordinator tests verify that invalid or inactive requests do not reach the abstract custody signer or broadcaster; the browser demo has a separate wallet-sign-and-submit path.
5. Reconciliation tests reject a historical payment outside the authorization window and reject reconciliation after expiry.
6. The PostgreSQL governed-agent integration test links the credential-derived intent, issuer self-approval rejection, distinct approval, Horizon-stubbed reconciliation and persisted audit chain.
7. Other PostgreSQL integration tests verify SEP-53 challenge replay protection and rollback when audit persistence fails.

These checks establish a **governance architecture with an integrated, database-backed test path and independently tested security boundaries**, which is the defensible innovation claim. Source includes a browser wallet-sign/broadcast path, but no witnessed run yet proves it is operating against the current deployed API and database.

**Evidence required to claim a full live workflow:** one judge-witnessed run linking agent credential/ID, intent ID, policy outcome, distinct approver, wallet signature, Testnet transaction URL, Horizon result and persisted `EXECUTED`/audit record. Do not substitute historical payment screenshots for this correlated workflow evidence.

## 7. Innovation assessment framing

AION X's strongest innovation claim is its **authority-separated agent payment architecture**: least-privilege agent credentials, issuer-separated human approval, policy-gated wallet-owner signing, exact-hash execution controls and independent ledger verification form one governed financial workflow.

This is a product differentiation argument supported by implementation and test evidence. It is **not** a claim that no other product has similar features, nor a substitute for a comparative market study or the outstanding live end-to-end demonstration.


## 8. Competitive landscape and defensible differentiation

AION X is entering an active category. It does **not** claim that agent wallets, spend limits, human approval or secure signing are individually unprecedented.

Public product material shows meaningful overlap:
- **MetaMask Agent Wallet** describes dedicated agent wallets, spend limits, pre-transaction checks and 2FA approval in Guard Mode: https://metamask.com/en-GB/news/best-agentic-wallets-2026
- **Coinbase AgentKit / Agentic Wallets** emphasizes isolated key handling, human-defined spending controls and agent payment tooling: https://www.coinbase.com/developer-platform/products/agentkit
- **Cobo Agentic Wallet** describes policy-bound agent actions and human-in-the-loop approval: https://www.cobo.com/
- **Crossmint** describes agent wallets with scoped signer permissions and programmable controls: https://www.crossmint.com/learn/agent-wallets-compared
- **Keyban Agent Wallet** describes agent identity, dedicated budgets, policy checks and optional human approval: https://www.keyban.io/en/agent-wallet/

These sources establish that the broad category is competitive; they do not establish a complete feature-by-feature independent audit of each vendor. The comparison below is deliberately limited to publicly described positioning.

| Dimension | Publicly described market approaches | AION X's specific design proposition |
|---|---|---|
| Agent identity and scope | Agent wallets, isolated keys, scoped signers and budgets are available in the market | Organization-scoped, revocable API credential whose authority is limited to creating payment intents |
| Human approval | Several providers offer 2FA, exception approvals or configurable human-in-the-loop controls | Explicit issuer separation: the human who issued the agent credential cannot approve the payment intent created by that credential |
| Signing authority | Products use dedicated agent wallets, TEE/MPC signers, smart accounts or hardware confirmation | Wallet-owner signs the approved Stellar transaction locally; the API is not a wallet-key custodian and cannot create the signature |
| Execution integrity | Vendors describe policy checks, transaction simulation, allowlists or custody controls | The Stellar XDR verifier checks a Testnet payment envelope against authorization details; concrete custody/broadcast adapters and pre-broadcast hash reservation are not implemented on `main` |
| Settlement proof | Vendors describe audit trails, transaction monitoring and supported payment rails | Stellar Horizon is treated as an independent settlement source, with reconciliation linked to the governed intent and append-only audit evidence |
| Network focus | Many products emphasize EVM, Solana, multi-chain, cards or x402 rails | A deliberately narrow Stellar-native Testnet proof path using native XLM, with broader asset/network support clearly marked as future scope |

### Defensible innovation statement

AION X's defensible proposition is not “the first AI wallet” or “the only wallet with human approval.” It is a specific, testable governance pattern for agent-originated Stellar payments:

1. The agent credential can originate an intent but has no approval or signing authority.
2. The credential issuer is structurally disqualified from approving the intent it delegated.
3. A distinct authorized human approves the exact intent under organization policy.
4. The repository's XDR verifier checks the proposed Stellar Testnet payment against the authorized source, destination, asset, amount, fee and time bounds before the typed custody boundary.
5. The reconciliation service checks Horizon transaction time against the authorization window, rejects expired authorizations, and conditionally records a unique transaction hash.
6. Audit events are hash-chained and the database prevents mutation/deletion.

The differentiation is the **combined authority boundary and evidence chain**, not any single feature in isolation. The verifier, reconciliation and audit checks are implemented and tested, but the complete wallet-sign-to-broadcast workflow is not integrated on `main`. Judges should be shown the negative-authority tests as prominently as the successful payment, and should be told which integration stages remain incomplete.

### What would make this claim stronger

- A live judge walkthrough of the complete six-stage flow above.
- Automated tests proving the issuer cannot approve, the agent cannot execute, and transaction substitution/concurrent replay are rejected.
- A side-by-side comparison using only verified public documentation and a clear “not disclosed / not verified” category.
- Independent security reviewers' signed findings and remediation status.
- A customer design-partner interview or pilot requirement that validates why issuer-separated approval and independent settlement evidence matter.

Until these artifacts exist, the architecture is a credible differentiated design with implementation evidence, not a proven market-exclusive invention.


### Standards comparison: AP2 is complementary, not a claim of novelty

Google's Agent Payments Protocol (AP2) describes user-approved mandate delegation and action authorization, including signed mandate content and trusted-surface consent: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/agent_authorization.md

AION X should not claim to invent delegated mandates, signed user authorization or agent payment governance. Its proposed contribution is a concrete Stellar execution/control implementation around a different operational boundary:

- AP2 is an authorization and agent-commerce protocol model; AION X is an application/payment execution infrastructure prototype scoped to Stellar Testnet.
- AION X explicitly prevents the human who issued a specific agent credential from approving an intent created with that credential.
- The implemented Stellar XDR verifier checks a proposed payment envelope against authorization fields; concrete custody and broadcaster adapters are not included on `main`.
- AION X records reconciliation only after Horizon confirms a transaction inside the authorization's time window, with a conditional database update and audit evidence. Pre-broadcast hash reservation is not implemented.

These are complementary layers: future interoperability could map an AION X governed payment intent to a verifiable mandate, but no AP2 interoperability is implemented or claimed today.
