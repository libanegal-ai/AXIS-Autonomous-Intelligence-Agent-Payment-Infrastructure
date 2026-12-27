# AION X — Full Orbit Final Submission Pack

**Hackathon:** Stellar Hacks: Full Orbit — The 2026 Year in Review Hackathon  
**Project:** AION X — AI Agent Wallet & Payment Infrastructure  
**Organisation:** Axis Ledger Lab Ltd  
**Network:** Stellar Testnet  
**Submission candidate branch:** `feat/aion-x-module-dashboard-shell`  
**Candidate commit at pack creation:** `546654937adccb842a1fe7b3c9fe01751b7e3d93`  
**Related implementation PR:** [#48](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48)  
**Status:** Judge preparation material. This is not a claim of a winning score, production readiness, or completion of every product surface.

## 1. One-sentence pitch

AION X gives organisations a safe way to let AI agents request Stellar payments without giving those agents authority to approve, sign, or control wallet keys: narrow agent identity, policy enforcement, separate human approval, wallet-owner signing, and independent on-chain reconciliation.

## 2. The problem and the solution

AI agents are increasingly able to call tools and initiate workflows, but giving an agent unrestricted access to a wallet creates an unacceptable authority and accountability problem. A simple wallet connection does not answer who requested a payment, which organisation authorised it, whether policy was respected, who approved it, who signed it, or whether settlement actually occurred.

AION X inserts explicit governance between agent intent and blockchain settlement:

`Agent identity → scoped credential → organisation policy → distinct human approval → wallet-owner signature → Stellar Testnet submission → Horizon reconciliation`

The key design decision is separation of authority:
- Agent credentials are restricted to payment-intent creation.
- Credentials cannot approve, sign, broadcast, reconcile, or access private keys.
- A separate authorised human approves when required.
- The wallet owner reviews and signs locally.
- The API independently checks the resulting transaction and matching payment operation against Stellar Horizon before marking it confirmed.

## 3. Why this is a meaningful Stellar build

AION X connects the agent-payments direction highlighted in Stellar's 2026 ecosystem with an explicit, inspectable financial-authorisation layer. It uses Stellar as the settlement and evidence network rather than treating blockchain as a decorative wallet-connect feature.

The submission demonstrates:
- Native XLM payment intents on Stellar Testnet.
- Human-controlled wallet signing; no agent-held wallet secret.
- A pre-broadcast transaction-hash reservation to reduce duplicate execution risk.
- Independent Horizon transaction and payment-operation verification.
- A documented path from agent identity and organisation policy to verifiable settlement.

**Innovation claim boundary:** AION X is a prototype implementation of a governed agent-payment workflow. It does not claim to have invented agent payments, nor does it claim autonomous agent signing, MPC custody, Soroban deployment, Mainnet settlement, or a novel cryptographic primitive.

## 4. Working product: what judges can inspect

### Core end-to-end candidate flow
1. An OWNER/ADMIN creates an organisation-scoped agent; it starts PAUSED.
2. The agent is activated and receives a short-lived credential with the fixed `payments:intents:create` scope.
3. The credential is displayed once; stored credential data does not expose the secret again.
4. The agent credential submits a payment intent bound to the correct organisation and agent.
5. The API checks credential validity, agent state, organisation binding, rate limits, idempotency, sponsor attribution and payment policy.
6. A different authorised human approves; the sponsor/requester cannot approve their own request.
7. The linked wallet owner reviews and signs locally.
8. The exact signed transaction hash is reserved before broadcast.
9. The signed transaction is submitted to Stellar Testnet.
10. The API independently reconciles the transaction and matching payment operation through Horizon.

### Eight product surfaces — honest implementation status

| Surface | Candidate status | Evidence-backed scope |
|---|---|---|
| AION Wallet | Partial | Desktop wallet adapter, mobile adapter code and SEP-53 identity proof; live device/API integration remains unverified |
| AION Pay | Implemented for the scoped Testnet flow | Policy-bound intents, distinct approvals, wallet-owner signing, hash reservation and Horizon reconciliation |
| AION Agents | Implemented API foundation | Organisation-scoped lifecycle, PAUSED default, short-lived scoped credentials, issue/list/revoke and agent-originated intents |
| AION Connect | Partial | Authenticated versioned API and endpoint catalog; no complete SDK, self-service developer portal or webhook console |
| AION Sentinel | Partial | Payment limits, approval separation, credential restrictions and read-only audit verification; no full risk-operations product |
| AION Treasury | Partial | Ledger data model and read-only account/balance/journal endpoints; no fully evidenced double-entry posting/reversal workflow |
| AION Commerce | Partial | Merchant and invoice lifecycle APIs; no full checkout or settlement product |
| AION Intelligence | Partial | Read-only 30-day payment overview; no forecasting/simulation product |

The interactive module directory in the demo exposes these statuses and the implemented/remaining scope. Do not describe all eight surfaces as complete.

## 5. Automated engineering evidence

The following three GitHub Actions workflows passed on the same candidate commit, `546654937adccb842a1fe7b3c9fe01751b7e3d93`:

| Workflow | Run | Result |
|---|---:|---|
| AION X Validation | [52183113660](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113660) | PASS |
| AION X API identity checks | [52183113678](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113678) | PASS |
| AION X demo build | [52183113684](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113684) | PASS |

The full validation run completed the `api-postgres`, `staging-image`, and `staging-runtime` jobs successfully. Its PostgreSQL job validated Prisma, generated the client, applied isolated CI migrations, checked the migrated schema, built and type-checked the API, and ran identity, payment/PostgreSQL integration, agent permission, Treasury, Sentinel, Intelligence, Connect, Commerce and wallet-link PostgreSQL integration tests. The temporary Docker staging stack passed its API health and migration checks and was torn down.

**What this proves:** the exact candidate commit passed the listed automated CI jobs.

**What this does not prove:** a live judge's clean-clone walkthrough, a witnessed agent-originated Testnet payment, live desktop/iPhone WalletConnect compatibility, customer demand, independent security assurance, or production readiness.

## 6. Independently inspectable Stellar evidence

The repository README links two historical successful human-wallet-signed Stellar Testnet transfers:
- 10 XLM: [Horizon transaction](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be).
- 1 XLM: [Horizon transaction](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b).

These historical transactions are evidence that Testnet payments occurred. They are **not** proof that those payments were originated by the AION X agent workflow. For the strongest Working Product demonstration, judges should witness one fresh governed run and match its agent ID, intent ID, policy decision, separate approval, wallet signature, reserved transaction hash and Horizon receipt.

## 7. Market fit

### Initial users
- AI-agent and tool-platform developers that need payment capability without handing agents unrestricted wallet authority.
- SaaS and API businesses exploring usage-based or machine-to-machine payments.
- Organisations deploying internal agents that need spending limits, approval separation and auditable payment evidence.
- Payment infrastructure teams integrating agent-originated requests into existing human-controlled financial operations.

### Why they may care
- **Risk containment:** agents can request, not unilaterally approve or sign.
- **Accountability:** each intent is associated with an agent and sponsoring organisation/user.
- **Control:** limits, expiry, revocation, idempotency and approval separation are enforced in the workflow.
- **Verifiability:** settlement status is tied to independently queried Stellar evidence.

### Market-fit evidence status
The product hypothesis and target-user groups are defined. This repository does not yet contain verified customer interviews, signed pilots, conversion data, willingness-to-pay evidence or measured production outcomes. Do not claim product-market fit. The highest-value remaining market-fit work is to run permissioned discovery interviews and a witnessed usability pilot, recording the problem frequency, current workaround, integration objections and willingness to pay.

## 8. Suggested five-minute judge walkthrough

| Time | Demonstration | What the judge should verify |
|---|---|---|
| 0:00–0:30 | Explain the authority boundary | Agent can request; humans approve and sign |
| 0:30–1:15 | Open the eight-module directory | Status labels distinguish implemented, partial and planned work |
| 1:15–2:00 | Create/activate an agent and issue a credential | PAUSED default, narrow scope, one-time secret display |
| 2:00–2:40 | Submit an agent-originated payment intent | Agent/sponsor attribution, organisation binding and policy |
| 2:40–3:20 | Show separate approval and wallet signing | Requester cannot self-approve; wallet owner signs locally |
| 3:20–4:20 | Submit and reconcile on Stellar Testnet | Same reserved hash, successful Horizon transaction and matching payment operation |
| 4:20–5:00 | Show credential revocation and CI evidence | Revoked credential is rejected; exact candidate checks are green |

Only perform the live payment segment when the exact candidate has been clean-cloned, configured with disposable test data, and the wallet/device path has been rehearsed. Never use real funds or show secrets.

## 9. Rubric alignment — targets, not predicted scores

| Official category | Maximum | What the submission can show | Main remaining risk |
|---|---:|---|---|
| Working product | 30 | Runnable browser/API candidate, agent-originated intent path, policy/approval/signing boundaries, Stellar Testnet reconciliation logic and green exact-head CI | Need a witnessed fresh end-to-end payment and independent clean-clone run |
| Innovation | 25 | Narrow agent credentials, explicit separation of request/approval/signing and independently verified settlement | Judges may view this as a strong integration rather than a novel protocol |
| Market fit | 25 | Clear initial buyer/users and concrete governance problem | No independently evidenced interviews, pilot, willingness-to-pay or repeat usage yet |
| Code quality | 20 | Modular API foundations, organisation scoping, Prisma/PostgreSQL integration tests, staging checks and explicit evidence boundaries | Independent security review and final combined-stack review remain open |

The table is a preparation map, not an estimate of awarded points. Only work completed within the hackathon period is eligible under the rules.

## 10. Final judge checklist

- [ ] Confirm the submitted repository is public and the exact submitted commit is identified.
- [ ] Confirm the judge can follow the README and demo runbook from a clean clone.
- [ ] Confirm all required environment variables are documented without secrets.
- [ ] Build the API and browser demo from the same candidate SHA.
- [ ] Run the API against a disposable PostgreSQL database only.
- [ ] Complete a witnessed agent-originated Testnet payment and retain sanitized evidence.
- [ ] Verify the resulting transaction hash and payment operation on Stellar Horizon.
- [ ] Test the supported desktop wallet on a real device/browser.
- [ ] Test iPhone/mobile WalletConnect pairing and return-to-app on a real device if mobile support is claimed.
- [ ] Record unsupported paths honestly; do not mark untested paths PASS.
- [ ] Keep the PR stack unmerged until the previously defined release gates are met.
- [ ] Submit before the published deadline and complete the official submission form/rules acceptance.

## 11. Security and scope disclaimer

Stellar Testnet only; native XLM only. Do not use real funds. Agent credentials do not hold wallet keys and cannot approve or sign. The current implementation candidate is not a production payment service. No Mainnet readiness, custody authorisation, independent security audit, certification, regulatory approval or product-market fit is claimed.

---
**AION X — Intelligence That Pays. Infrastructure That Trusts. Payments That Scale.**
