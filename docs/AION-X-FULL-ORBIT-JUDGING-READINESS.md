# AION X — Full Orbit Judging Readiness & Evidence Register

**Prepared:** 2026-12-27  
**Current candidate commit:** `f573ba70d70a9cf941452f96a3ea95cefa0cc874`  
**Repository:** `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`  
**Owner:** Axis Ledger Lab Ltd  
**Purpose:** Map the current, verifiable implementation to the four published judging criteria. This is an evidence register and execution plan, not a claim of a perfect score or completed external validation.

## 1. Executive status

**Current status: strong implementation candidate; not a 100/100 verified submission yet.**

The current candidate includes organization-scoped agent creation, listing, activation, pause and irreversible revocation; one-time credential issuance, metadata listing and revocation; and an agent-authenticated payment-intent action in the browser demo. Agent requests enter the existing human approval queue. The end-to-end wallet flow remains human-approved and wallet-owner-signed. Exact-head CI for the current candidate is running; earlier full validation passed on the immediately preceding candidate `b0d925d4500a671c4183b258e4c067b859622774`.

The following must not be represented as completed until evidence is attached:

- Live desktop and mobile wallet compatibility testing.
- A completed customer discovery programme or customer-backed pilot.
- An independent security review and retest.
- A merged, clean release candidate with a repeatable judge walkthrough.

No Mainnet, real-money, custody, autonomous signing, security certification or regulatory approval is claimed.

## 2. Judging scorecard — evidence, not promises

The published rubric totals 100 points: Working Product 30, Innovation 25, Market Fit 25, Code Quality 20. Any score estimate is provisional; only the judges assign the official score.

| Criterion | Maximum | Evidence currently available | Evidence still required |
|---|---:|---|---|
| Working Product | 30 | API-backed payment governance; agent-scoped credentials; agent-originated intent endpoint; CI and PostgreSQL integration tests; Testnet wallet-signing and Horizon reconciliation flow documented | Demonstrate one clean-clone, end-to-end agent-originated request through policy, separate human approval, wallet signature, Stellar Testnet submission and independent verification; live desktop/mobile wallet matrix |
| Innovation | 25 | Agent identity bound to organization and agent; one-time secret display; hashed credential storage; fixed least-privilege scope; revocation, expiry and rate limiting; agent cannot approve or sign | A judge-observable walkthrough showing the differentiated control boundary and a clear comparison with ordinary wallet/API integrations |
| Market Fit | 25 | Target users, problem hypothesis, proposed pilot scopes, discovery questions and unvalidated pricing hypotheses documented in the market-fit plan | Real interviews with permissioned notes; at least one real pilot or usability trial; measured outcomes; evidence of repeat use or willingness to pay |
| Code Quality | 20 | TypeScript/NestJS/Prisma implementation; migrations; isolated PostgreSQL integration coverage; API build/typecheck and Docker validation in CI | Independent security report with exact SHA; resolve and retest release-blocking findings; clean PR dependency/release history; reproducible clean-clone test |

### Current CI evidence

For prior candidate SHA `b0d925d4500a671c4183b258e4c067b859622774`:

- GitHub Actions run `52170166343` — **AION X Validation: success**.
- GitHub Actions run `52170166658` — **AION X API identity checks: success**.

The recorded checks include Prisma schema validation/client generation, isolated PostgreSQL migrations and schema diff, API build/typecheck, identity and wallet-link tests, payment tests including agent-credential PostgreSQL integration coverage, wallet-link PostgreSQL integration tests, and an isolated staging API Docker image build. These checks passed on `b0d925d...`; they do not yet include the later agent lifecycle test expansion and documentation updates in the current SHA.

These results apply only to the exact commit above and the checks actually executed. They are not a live device test, external penetration test, independent security review, or production deployment.

## 3. Working Product — required judge walkthrough

### Intended demonstrable lifecycle

1. An organization OWNER/ADMIN creates or selects an active agent.
2. OWNER/ADMIN issues a credential for that agent. The token is shown once; only its hash is persisted.
3. The agent authenticates with its bearer credential and organization context.
4. The agent submits a payment intent for its bound agent identity.
5. The API checks credential status, expiry, organization/agent binding, rate limit, agent status, sponsor status/membership, payment policy, amount limits and idempotency.
6. A different authorized human reviews and approves the request. The sponsoring requester cannot approve their own request.
7. The linked wallet owner reviews the exact Stellar Testnet transaction and signs locally.
8. The application reserves the exact signed transaction hash before broadcast.
9. The signed transaction is submitted to Stellar Testnet.
10. The API independently checks the transaction and matching payment operation through Horizon before marking it confirmed.
11. The audit record and transaction hash are shown to the judge.

### Important implementation boundary

The browser demo now exposes agent provisioning, activation/pause/revocation, one-time credential issuance, credential metadata/revocation, and an agent-originated runtime request. The API response returns the secret once alongside credential metadata; the UI holds it in page memory only. A live clean-clone walkthrough is still required before this UI flow can be marked demonstrated.

### Working Product acceptance evidence

Attach all of the following before marking this criterion fully complete:

- [ ] Clean clone instructions pass on a new machine/environment.
- [ ] Dedicated disposable PostgreSQL database is used; no unrelated project database is reused.
- [ ] API and demo build from the same exact commit SHA.
- [ ] Live judge walkthrough: OWNER/ADMIN issues an agent credential; token appears once and is not returned by list endpoint.
- [ ] Agent credential can create an intent only for its bound organization and agent.
- [ ] Expired, revoked, paused-agent, wrong-organization and rate-limited credentials are rejected.
- [ ] Payment policy blocks an over-limit request.
- [ ] Sponsor/requester cannot approve; a separate eligible human can approve.
- [ ] Wallet owner signs the exact approved transaction; no secret key reaches AION X.
- [ ] Desktop wallet test passes with sanitized evidence.
- [ ] Mobile wallet test passes, including deep-link return-to-app and resume.
- [ ] Horizon independently confirms the exact transaction and payment operation.
- [ ] A rejected signature, mismatch, failed transaction or duplicate callback never appears as confirmed.

## 4. Innovation — judge-facing explanation

AION X is not claiming that agent payments or Stellar wallets are individually new. Its proposed distinction is a governed authorization chain around agent-originated payment requests:

**Agent identity → narrow credential → policy decision → distinct human approval → wallet-owner signature → Stellar settlement → independent verification.**

The agent credential is not a wallet key. It cannot approve, sign, broadcast, reconcile or access human-session routes. The sponsoring human is attributable, and a separate authorized human must approve. The wallet owner remains the signing authority.

For the live demo, show the positive path and at least three negative paths: wrong organization/agent, revoked credential, and requester self-approval. Explain precisely which actions the agent cannot perform.

## 5. Market Fit — real-world validation protocol

Market-fit documents and pricing hypotheses are not evidence of customer demand. Do not create fictional interview notes, customer logos, pilot results, endorsements, commitments or revenue.

### Priority interview segments

- AI agent infrastructure developers building tool-using or commerce agents.
- Fintech/payment orchestration teams exploring machine-to-machine payments.
- Treasury/operations teams responsible for approvals, limits and reconciliation.
- Wallet or developer-platform teams supporting Stellar integrations.

### Minimum discovery record

For every actual interview, record:

- Interview ID and date/time (UTC).
- Organization and participant role, only with permission.
- Consent to take notes and separate consent to quote or publish.
- Current workflow and actual pain point in the participant's own words.
- Frequency and consequence of the problem.
- Existing solution/workaround and its cost.
- AION X workflow shown and features actually tested.
- Objections, security requirements and missing integrations.
- Whether a follow-up or pilot was agreed.
- Evidence reference and reviewer.

Do not store personal or confidential information that is not needed. Redact identifying details unless the participant explicitly consents to attribution.

### Interview questions

1. Do your AI agents currently need to initiate payments or financial actions? Give a recent real example.
2. How are agent identity, spending limits and payment approvals controlled today?
3. Which failure would be most costly: unauthorized spend, duplicate payment, wrong recipient, lost audit trail or failed reconciliation?
4. Who must approve a payment, and must that approver be different from the agent sponsor?
5. Which wallet/network and API standards are already used?
6. What evidence must be retained for audit or compliance?
7. What would prevent adoption of an external policy and verification layer?
8. Would you test a Testnet prototype? What exact workflow should it demonstrate?
9. What measurable result would justify a paid pilot?
10. Who owns the budget and procurement decision?

### Pilot protocol

A pilot is not complete merely because a participant agrees to try the product. Record the actual test, dates, environment, participants, test cases, failures and measured outcomes.

Suggested first pilot: one developer or operations team, one organization, two distinct human approvers, one disposable Stellar Testnet wallet, one native-XLM payment, and explicit policy limits.

Suggested measures:

- Time to first successful governed payment.
- Correct policy block rate for intentionally invalid/over-limit requests.
- Approval completion rate and median approval time.
- Percentage of submitted transactions reconciled to the exact approved intent.
- Duplicate submission count.
- Setup/integration time.
- Repeat usage after the first session.
- Whether the participant requests a follow-up or paid evaluation.

### Market-fit evidence checklist

- [ ] Five or more genuine discovery interviews completed and documented (target, not yet claimed).
- [ ] At least one real prototype usability session or pilot completed.
- [ ] Findings include objections and negative feedback, not only positive comments.
- [ ] Participant permission for any quote, logo or attribution is recorded.
- [ ] Pilot metrics are calculated from actual observed sessions.
- [ ] Pricing willingness is recorded as a participant response, not treated as revenue.
- [ ] A clear decision is documented: continue, change segment, change product or stop.

## 6. Code Quality — independent review and release hygiene

### Current code-quality evidence

The candidate contains organization/agent-bound credentials, hashed token persistence, one-time token display, expiry, revocation, a fixed `payments:intents:create` scope, PostgreSQL-backed rate limiting, sponsor revalidation, agent status checks, audit events and integration coverage.

### Independent security review

The reviewer must be independent of the implementation. The review must identify the exact commit SHA and include:

- Authentication, session and MFA boundaries.
- Authorization, tenant isolation and IDOR.
- Credential issuance, storage, expiry, revocation and replay.
- Payment policy, concurrent requests, idempotency and approval separation.
- Wallet challenge/domain binding, transaction integrity and key handling.
- Stellar/Horizon failure modes and reconciliation.
- Audit integrity, logs, secrets, dependencies and deployment configuration.

Required deliverables: signed report, findings register with severity and reproduction details, remediation evidence, retest results, exclusions and a final PASS / CONDITIONAL PASS / FAIL recommendation.

**No unresolved Critical or High finding may pass the release gate.** Do not call the product audited or independently assured until the report exists and supports that claim.

### Pull request and release hygiene

- PR #45 (`docs: prepare AION X Full Orbit judge guide`) is still Draft and unmerged.
- PR #46 (`feat: add governed agent identity and payment credentials`) is open and unmerged; it is stacked on PR #45.
- Do not merge a child PR before its base/dependency is resolved and the final diff is reviewed.
- Review stale/superseded open PRs individually; do not mass-close or merge them without checking their unique changes.
- Re-run CI on the final release candidate SHA.
- Run a clean-clone build and judge walkthrough.
- Tag the exact candidate only after all mandatory gates pass.

### Release checklist

- [ ] PR dependencies reviewed and resolved.
- [ ] Final PR diff reviewed by a maintainer other than the author where possible.
- [ ] All required CI checks green on the exact final SHA.
- [ ] Clean-clone setup/build/demo completed.
- [ ] Real-device wallet matrix completed.
- [ ] Independent security review completed and release-blocking findings retested.
- [ ] Staging isolation and rollback evidence recorded.
- [ ] Final release decision names approver, SHA, environment and scope.
- [ ] No production/Mainnet action occurs without separate explicit authorization.

## 7. External evidence templates

### Device test record

```text
Test ID:
Date/time UTC:
Tester:
Witness:
Commit SHA:
Device / OS:
Browser:
Wallet and version:
App/API environment:
Test case:
Expected result:
Actual result:
PASS / FAIL / BLOCKED / NOT SUPPORTED:
Sanitized screenshot/video reference:
Defect ID:
Retest result/date:
```

Never record seed phrases, private keys, recovery codes, pairing secrets, bearer tokens or unredacted authorization headers.

### Customer interview record

```text
Interview ID:
Date/time UTC:
Organization/segment:
Participant role (permissioned):
Consent to notes: YES / NO
Consent to quote/attribute: YES / NO
Problem described:
Current workaround:
Observed cost/frequency:
AION X workflow shown:
Participant reaction:
Objections / missing requirements:
Pilot or follow-up agreed:
Evidence reference:
```

### Security finding record

```text
Finding ID:
Reviewer:
Review date:
Exact commit SHA:
Affected component:
Severity:
Description and impact:
Reproduction steps:
Recommended remediation:
Owner:
Fix commit:
Retest evidence:
Status:
```

## 8. Submission integrity

The hackathon rubric explicitly states that only work completed during the hackathon is scored and that unconfirmable claims count as not done. Keep commit history, exact-SHA CI results, demo evidence and external validation records. Do not backdate work, fabricate users, interviews, pilots, security reviews, usage, revenue or endorsements, or claim a capability that cannot be demonstrated.

**Final status:** This document prepares the evidence process. It does not itself complete the external tests, customer validation, security review, merge or release gates. A 100/100 score cannot be guaranteed; the goal is to make every claimed capability directly reproducible and independently confirmable.
