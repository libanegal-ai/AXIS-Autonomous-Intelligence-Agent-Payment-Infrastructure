# AION X — 100/100 Judge Execution Plan

**Purpose:** raise the quality and judge-verifiability of AION X against the official Stellar Hacks: Full Orbit rubric.  
**Status:** execution target only — not a current score, guarantee, or claim that outstanding work is complete.  
**Repository:** `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`  
**Current implementation candidate:** `45fcb5e70470b645a7bbbb83eb758a57179599c0` on `feat/aion-x-module-dashboard-shell`.  
**Related implementation PR:** [#48](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48).

## 1. Scoring target

| Official criterion | Maximum | Stretch target | What must be demonstrated |
|---|---:|---:|---|
| Working Product | 30 | 30 | Clean-clone setup and a witnessed agent-originated Testnet payment through policy, separate human approval, wallet-owner signing, submission and independent Horizon reconciliation; negative-path tests; supported desktop and mobile wallet evidence |
| Innovation | 25 | 25 | Show why agent identity, narrow credentials, sponsor attribution, payment-policy enforcement, separate approval and verifiable settlement are materially different from a basic wallet/API integration |
| Market Fit | 25 | 25 | Genuine target-user discovery, at least one observed usability session or pilot, measured outcomes, real objections and evidence of repeat-use or willingness to pay |
| Code Quality | 20 | 20 | Exact-head green CI, clean-clone reproducibility, reviewed final combined diff, independent security review, and remediation/retest of release-blocking findings |
| **Total target** | **100** | **100** | **All claims supported by reviewable evidence** |

The target is intentionally not represented as the current score. Judges may award fewer points, and only work completed within the official hackathon period is eligible.

## 2. Evidence already available

### Exact-head automated checks

Candidate `45fcb5e70470b645a7bbbb83eb758a57179599c0` has successful GitHub Actions runs:

- [AION X demo build — run 52183113684](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113684).
- [AION X API identity checks — run 52183113678](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113678).
- [AION X Validation — run 52183113660](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113660).

The validation workflow covers Prisma validation/client generation, isolated PostgreSQL migrations and schema-diff checks, API build/typecheck, identity and wallet-link tests, payment tests, agent permission tests, Treasury/Sentinel/Intelligence/Connect/Commerce unit suites, wallet-link PostgreSQL integration tests, staging image build, and a disposable Docker staging runtime health/migration check.

These are automated checks on the exact candidate. They are not a witnessed live payment, external device-compatibility test, customer validation, penetration test, or independent security review.

### Implemented capability evidence

The implementation candidate includes organisation-scoped agent lifecycle and short-lived, least-privilege credentials; agent-originated payment-intent creation; sponsor attribution; policy enforcement; distinct human approvals; wallet-owner signing; transaction-hash reservation before broadcast; and Horizon reconciliation logic.

The security boundary must be stated accurately: agent credentials can create payment intents only. They cannot approve, sign, broadcast, reconcile, link wallets, or access private keys. The wallet owner signs explicitly. The current network scope is Stellar Testnet with native XLM.

### Render boundary

The Render frontend was last observed live at `https://aion-x-demo-free.onrender.com`, deployed from commit `caf74634221d380daa9722fd85190e5f4cd8dbf4`. This is older than the current candidate above and must not be described as a deployment of candidate `7f8838e...`.

The Render API service deploys from `main`; it has not been proven to be the API build for the current feature candidate. Do not point the demo at a shared or production database to make a judge demonstration appear integrated. The current cloud deployment is not proof of a current-candidate end-to-end flow.

## 3. Remaining proof required

### A. Working Product — 29/30 target

- [ ] Run the exact candidate from a clean clone using README instructions.
- [ ] Use a dedicated disposable PostgreSQL database, separate from all unrelated or production databases.
- [ ] Record exact API and frontend commit/build identifiers.
- [ ] Create an agent as OWNER/ADMIN; show it starts PAUSED.
- [ ] Activate the agent and issue a short-lived credential; show the secret once only.
- [ ] Verify credential listing returns metadata, not the secret.
- [ ] Submit an agent-originated payment intent using the credential.
- [ ] Demonstrate wrong-organisation, wrong-agent, paused-agent, revoked-token, expired-token and rate-limit rejection.
- [ ] Demonstrate a policy-blocked request and requester/sponsor self-approval denial.
- [ ] Approve with a separate authorised human.
- [ ] Have the wallet owner review and sign the exact approved transaction locally.
- [ ] Submit to Stellar Testnet and link the transaction hash to the intent, approvals and audit events.
- [ ] Independently verify the matching transaction and payment operation through Horizon.
- [ ] Confirm AION X marks the intent confirmed only after reconciliation.
- [ ] Record desktop wallet compatibility and mobile WalletConnect return-to-app on real devices.
- [ ] Retain a short sanitized recording and a timestamped evidence log.

A historical Testnet transfer is not proof of an AION X-governed agent payment unless the same transaction is tied to the agent, intent, policy, approvals, wallet signature, hash reservation and reconciliation record.

### B. Innovation — 24/25 target

- [ ] Prepare a short judge demonstration that contrasts a basic wallet integration with AION X's constrained agent credential and governed payment lifecycle.
- [ ] Show credential scope, organisation/agent binding, expiry, revocation and sponsor attribution.
- [ ] Show the agent cannot approve or sign.
- [ ] Show the human approval and wallet-owner signing boundary.
- [ ] Show independent settlement verification and the audit evidence chain.

Do not claim that agent payments or Stellar wallets are individually novel. The defensible innovation claim is the integrated governance and evidence workflow.

### C. Market Fit — 25/25 target

This criterion cannot be earned through code or a market-size estimate alone.

- [ ] Conduct at least five genuine interviews with target users, with consent and permissioned notes.
- [ ] Include developers building AI agents, fintech/payment teams, treasury/operations teams, or Stellar ecosystem developers.
- [ ] Record the actual current workflow, pain frequency, cost/consequence, existing workaround, objections and security requirements.
- [ ] Run at least one observed prototype usability session or pilot.
- [ ] Measure setup time, payment completion rate, policy-block accuracy, approval time, reconciliation match rate, duplicate prevention and repeat usage where applicable.
- [ ] Record willingness to test further or pay; do not represent interest as revenue.
- [ ] Document negative feedback and what changed as a result.

Do not invent interviewees, quotes, customer logos, pilot outcomes, letters of intent, revenue or endorsements.

### D. Code Quality — 20/20 target

- [ ] Preserve exact-head green CI and rerun it after every material code change.
- [ ] Complete a clean-clone build and test run.
- [ ] Review the final combined PR diff and resolve dependency/stack ordering.
- [ ] Obtain an independent security review against a named commit SHA.
- [ ] Cover authentication/MFA, tenant isolation, agent credential lifecycle, replay/rate limits, payment policy, approval separation, wallet challenge/domain binding, transaction integrity, Horizon failure modes, audit integrity, secrets, dependencies and deployment configuration.
- [ ] Fix and retest all Critical/High findings; document all other findings and accepted risks.
- [ ] Publish the review scope, reviewer independence, findings, remediation commits and final recommendation without claiming certification.

## 4. Judge evidence bundle

The final submission should provide:

1. Exact source commit SHA and repository URL.
2. Clean-clone setup and judge walkthrough instructions.
3. Links to exact-head successful CI runs.
4. A short recording of the live agent-originated governed Testnet payment.
5. Sanitized intent, policy, approval, agent ID, transaction hash and reconciliation references.
6. Direct Stellar Horizon link for the same transaction.
7. Desktop/mobile device test matrix with PASS/FAIL/BLOCKED outcomes.
8. Permissioned market discovery and pilot evidence.
9. Independent security report and remediation/retest evidence.
10. Explicit list of unsupported, incomplete or unverified capabilities.

Never publish passwords, seed phrases, private keys, MFA/recovery codes, access tokens, WalletConnect pairing secrets, or raw authorization headers.

## 5. Execution order

1. Freeze the candidate SHA and verify the current PR stack and exact-head CI.
2. Complete clean-clone setup and the full agent-originated Testnet walkthrough.
3. Run and record desktop/mobile wallet tests.
4. Conduct real customer discovery and an observed usability session/pilot.
5. Obtain independent security review and complete remediation/retest.
6. Consolidate the final reviewed diff and produce the evidence bundle.
7. Re-score the project using only eligible, judge-verifiable work completed during the hackathon.

## 6. Current score discipline

No revised numeric score is asserted by this plan. A score increase is justified only when new evidence closes the corresponding gap. A passing CI run must not be double-counted as live product proof, a Testnet payment must not be represented as an autonomous agent payment without linked workflow evidence, and planned customer/security work must remain marked incomplete until independently evidenced.

**Release and judging honesty:** AION X remains a Stellar Testnet demonstration. This plan does not authorize Mainnet, real-money custody, autonomous signing, paid cloud resources, production release, or any claim of independent security assurance.


## Latest exact-head evidence update (28 December 2026)

The current candidate is `45fcb5e70470b645a7bbbb83eb758a57179599c0` on `feat/aion-x-module-dashboard-shell` (PR #48). All three workflows on this exact SHA completed successfully:

- [AION X demo build — run 52183113684](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113684).
- [AION X API identity checks — run 52183113678](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113678).
- [AION X Validation — run 52183113660](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113660).

These results establish automated checks for this exact candidate only. They do not establish a witnessed agent-originated Testnet payment, live desktop/mobile wallet compatibility, customer/pilot validation, or independent security review. PR #48 remains Draft and unmerged pending the previously defined release gates.
