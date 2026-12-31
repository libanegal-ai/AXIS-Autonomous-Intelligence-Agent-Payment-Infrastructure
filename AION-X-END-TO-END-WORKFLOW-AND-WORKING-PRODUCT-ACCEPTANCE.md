# AION X — End-to-End Governed Payment Workflow & Working Product Acceptance

**Project:** AION X — Governed AI Agent Payments & Financial Infrastructure  
**Organisation:** Axis Ledger Lab Ltd  
**Network scope:** Stellar Testnet, native XLM  
**Purpose:** Implementation specification, judge walkthrough, test plan and evidence requirements for the complete governed payment lifecycle.

> **Evidence discipline:** This document defines the target workflow and acceptance criteria. It does not claim that the complete agent-to-Horizon workflow has already been witnessed. Mark a criterion PASS only when the corresponding code, reproducible test or live evidence exists.

## 1. Product security principle

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**

An AI agent may create a payment intent using narrowly scoped permissions. It must not approve its own request, access wallet private keys, sign, broadcast or reconcile a payment. A distinct authorized human approver and the wallet owner retain their separate authority boundaries.

## 2. Complete payment workflow

`AI Agent → Agent Identity → Financial Policy → Human Approval → Wallet-owner Signing → Stellar Testnet → Horizon Verification → Reconciliation`

### Stage 1 — AI Agent: payment initiation

**Purpose:** Create a structured payment intent without granting the agent signing authority.

Required intent data:

- `payment_intent_id` — unique server-generated identifier.
- `agent_id` and `organization_id`.
- Network and asset (current demo scope: Stellar Testnet and native XLM).
- Recipient public address and amount.
- Payment purpose / reference.
- Unique idempotency key.
- Creation timestamp and intent expiry.

**Acceptance criteria**

- An authenticated, active agent can create an intent within its granted scope.
- The server validates input and canonicalizes amount/address/network fields.
- Repeated requests with the same idempotency key do not create multiple executable payments.
- The agent cannot approve, sign, broadcast, reconcile or access wallet keys.
- Intent creation is recorded in the audit trail.

**Evidence to retain:** redacted request/response, agent ID, intent ID, organization ID, timestamp and idempotency outcome.

### Stage 2 — Agent Identity & Authorization

**Purpose:** Verify the caller and enforce least-privilege permissions before accepting the intent.

Checks:

1. Credential validity and secure credential handling.
2. Credential expiry and revocation status.
3. Agent active/paused state.
4. Organization membership and tenant isolation.
5. Permission scopes and endpoint authorization.
6. Rate limits and abuse controls.

**Required authority boundary:** The machine credential may permit `payment:intent:create`; it must not grant `payment:approve`, `wallet:sign`, `payment:broadcast` or `payment:reconcile`.

**Acceptance criteria**

- Invalid, expired, revoked or out-of-scope credentials are rejected.
- Cross-organization access is denied.
- Paused agents cannot create new intents.
- Rate limits are enforced server-side.
- Authentication and authorization outcomes are auditable without logging secrets or bearer tokens.

**Evidence to retain:** credential/agent reference (never the secret), scope decision, organization reference, status, timestamp and redacted API response.

### Stage 3 — Financial Policy Engine

**Purpose:** Evaluate the intent against deterministic organization policy before approval or signing.

Policy controls:

| Control | Required behavior |
|---|---|
| Per-transaction limit | Enforce the maximum amount for one payment |
| Daily spending limit | Enforce aggregate daily spend |
| Monthly spending limit | Enforce aggregate monthly spend |
| Recipient allowlist | Restrict payment destinations |
| Asset restrictions | Allow only configured assets |
| Network restrictions | Allow only configured networks |
| Velocity controls | Limit payment frequency / bursts |
| Emergency freeze | Block execution while frozen |
| Approval thresholds | Require the configured human approval |
| Policy version | Persist the exact policy version evaluated |

Possible outcomes:

- `ALLOW` — policy permits the next stage without additional policy approval.
- `REQUIRE_APPROVAL` — a distinct authorized human must approve.
- `DENY` — the intent is rejected.
- `FREEZE` — execution is blocked by an emergency or organization freeze.

**Concurrency requirement:** Spending reservations must be atomic. Concurrent requests must not collectively exceed a daily, monthly or per-transaction limit. A reservation must be released or finalized according to the payment's terminal outcome and the documented accounting rules.

**Acceptance criteria**

- Over-limit and disallowed-recipient cases are blocked or routed to the configured approval path.
- A frozen organization/wallet cannot proceed to signing or broadcast.
- Concurrent requests cannot overspend configured limits.
- The policy decision, reason codes, policy version and reservation reference are persisted.
- A changed amount, recipient, asset or network invalidates prior authorization and requires a fresh policy evaluation.

**Evidence to retain:** policy decision ID, outcome, reason codes, policy version, limits evaluated and reservation reference.

### Stage 4 — Distinct Human Approval

**Purpose:** Obtain explicit approval from an authorized human when required by policy.

Approval record should bind to:

- Exact payment intent ID and immutable payment details.
- Requester identity and organization.
- Approver identity, role and authorization basis.
- Policy decision and approval requirement.
- Decision (`APPROVED` / `REJECTED`).
- Timestamp, expiry and audit reference.

**Security requirements**

- Requester and approver must be distinct where non-self-approval is required.
- Only an authorized role can approve.
- Approval is bound to the exact amount, recipient, asset and network.
- Any material change invalidates the previous approval.
- Expired, revoked or already-consumed approvals cannot authorize execution.
- Approval does not itself sign or broadcast a transaction.

**Acceptance criteria:** No payment that requires approval can enter the signing path without a valid, unexpired, single-use approval by an eligible distinct approver.

**Evidence to retain:** approval ID, redacted requester/approver references, role, decision, bound intent fingerprint, timestamp and audit event.

### Stage 5 — Wallet-owner Signing

**Purpose:** Keep transaction signing under the independent control of the wallet owner.

Current demo dependencies:

- `@stellar/varial-sdk@7.0.0`
- `@stellar/stellar-sdk@17.5.0`

Before signing, verify:

1. Wallet owner and connected public account.
2. Stellar Testnet network.
3. Source account.
4. Destination account.
5. Native XLM asset and exact amount.
6. Fee and transaction sequence / validity.
7. XDR contents and transaction intent binding.
8. Current policy and approval validity.
9. No emergency freeze or revocation since approval.

**Security requirements**

- Private keys and signing secrets are never sent to the AI agent or ordinary API logs.
- The wallet owner reviews the exact transaction and explicitly signs it.
- The server validates the returned signed XDR against the approved intent before submission.
- A changed or mismatched XDR is rejected.
- User cancellation is not treated as successful signing or payment.
- The signing boundary cannot be bypassed by an agent credential.

**Acceptance criteria:** Only the authorized wallet owner can authorize the exact approved transaction; wrong network, wrong source, recipient/amount mismatch, stale approval and malformed XDR are rejected.

**Evidence to retain:** wallet public address, network, redacted signing session reference, XDR validation result and user-confirmed signing outcome. Never retain private keys or recovery phrases.

### Stage 6 — Stellar Testnet Execution

**Purpose:** Submit the owner-authorized transaction to Stellar Testnet.

Validate before submission:

- Network passphrase / network identity.
- Signed transaction XDR.
- Source and destination.
- Asset and amount.
- Transaction hash.
- Idempotency / submission state.
- Fee and sequence validity.

**Acceptance criteria**

- Only a validated, signed and authorized transaction is submitted.
- Submission is distinguishable from confirmation.
- Network timeouts and uncertain submission outcomes enter a safe pending state.
- Retrying an uncertain submission must first check the original transaction hash / network state; it must not blindly create and broadcast a second payment.
- Failed submission and failed on-chain transaction are recorded distinctly.

**Evidence to retain:** submission timestamp, network, transaction hash, redacted network response and submission status.

### Stage 7 — Independent Horizon Verification

**Purpose:** Verify the transaction using Stellar Horizon rather than trusting the submission response alone.

Verify:

- Exact transaction hash.
- Successful transaction status.
- Ledger sequence and close time.
- Source account.
- Payment operation type.
- Destination account.
- Asset identity.
- Exact amount.
- Fee where relevant.

**Acceptance criteria**

- A missing hash or unavailable Horizon response is not marked successful.
- A failed transaction is never marked confirmed.
- Amount, asset, source or destination mismatches are flagged.
- Timeouts use bounded retry/backoff and remain pending until resolved.
- Verification evidence includes the endpoint/network and observation timestamp.
- The system distinguishes submitted, confirmed and reconciled states.

**Evidence to retain:** redacted Horizon response, transaction hash, success flag, ledger, operation details and verification timestamp.

### Stage 8 — Reconciliation & Audit Evidence

**Purpose:** Match the internal payment record to independently verified Stellar facts.

| Internal record | External evidence |
|---|---|
| Payment intent ID | Transaction hash reference |
| Amount | Confirmed operation amount |
| Recipient | Confirmed destination |
| Asset | Confirmed Stellar asset |
| Network | Testnet identity |
| Execution state | Horizon transaction status |
| Settlement record | Ledger and close time |

Recommended lifecycle:

`CREATED → VALIDATED → APPROVAL_PENDING → APPROVED → SIGNED → SUBMITTED → CONFIRMED → RECONCILED`

Other supported terminal / exception states should include `REJECTED`, `EXPIRED`, `FAILED`, `PENDING_VERIFICATION` and `RECONCILIATION_MISMATCH`.

**Acceptance criteria**

- Each payment has one correlated internal record and an audit trail.
- Reconciliation is idempotent.
- A mismatch is surfaced and never silently marked reconciled.
- The payment reaches `RECONCILED` only after all required fields match authoritative Horizon evidence.
- Audit-chain integrity is verifiable and records cannot be silently rewritten.
- Reservation finalization/release follows the documented payment outcome.

**Evidence to retain:** reconciliation ID, internal ledger reference, Horizon verification reference, match result, audit event IDs and final state.

## 3. End-to-end evidence correlation

Every stage must use the same payment intent correlation key. The following is an illustrative structure only; replace all sample values with evidence from an actual witnessed run.

```json
{
  "payment_intent_id": "pi_demo_001",
  "agent_id": "agent_001",
  "identity_decision_id": "auth_001",
  "policy_decision_id": "pol_001",
  "approval_id": "apr_001",
  "wallet_signing_id": "sign_001",
  "stellar_tx_hash": "<actual-64-character-transaction-hash>",
  "horizon_verification_id": "hor_001",
  "reconciliation_id": "rec_001",
  "final_status": "RECONCILED"
}
```

Do not publish access tokens, MFA codes, private keys, seed phrases, passwords, database credentials or unredacted sensitive customer information.

## 4. Working Product score-improvement plan

The values below are planning targets, not guaranteed judge-awarded points. The final score is determined by the official rubric and evidence the judges can reproduce.

| Work item | Target uplift | Required proof |
|---|---:|---|
| One witnessed end-to-end governed payment | +3 | One fresh run linking all eight stages |
| Judge-ready live walkthrough | +2 | Reproducible clean-session runbook and recording |
| Browser and mobile wallet compatibility | +1 | Device/browser/wallet matrix with dated results |
| Failure, retry and duplicate-payment demonstrations | +1 | Automated tests and observed safe outcomes |
| End-to-end evidence and automated test coverage | +1 | Correlated evidence package and CI results |

**Working Product target:** 29–30/30, only after corresponding criteria are implemented, tested and evidenced.

### 4.1 Witnessed payment

Capture one fresh Testnet payment with linked evidence for:

- Agent identity and intent creation.
- Identity and permission decision.
- Policy result and spending reservation.
- Distinct human approval.
- Wallet-owner signing and XDR verification.
- Stellar submission.
- Horizon success and ledger.
- Reconciliation and final audit record.

A historical transfer is not a substitute for proof that the AION X governed workflow initiated and authorized that transfer.

### 4.2 Judge-ready walkthrough

The judge run should:

1. Open the public Render demo.
2. Confirm the application is connected to the intended API, not local demo rules.
3. Authenticate using the project's normal secure process.
4. Select the correct organization and active agent.
5. Create or resume a payment intent.
6. Show the identity and policy decisions.
7. Show approval by a distinct authorized human where required.
8. Have the wallet owner review and sign the exact transaction.
9. Open the resulting hash on Stellar Horizon Testnet.
10. Show the reconciliation result and correlated audit evidence.

If a stage is unavailable, record the observed failure. Do not replace a live result with a mock, screenshot or unrelated historical transaction.

### 4.3 Browser and mobile compatibility matrix

Record actual outcomes; do not mark a platform supported based on assumptions.

| Platform | Test cases | Result |
|---|---|---|
| Desktop Chrome | Connect, network check, sign, return | Pending evidence |
| Desktop Safari | Connect, network check, sign, return | Pending evidence |
| iPhone Safari | Wallet handoff, return-to-app, sign | Pending evidence |
| iPhone Chrome | Wallet handoff, return-to-app, sign | Pending evidence |
| Android Chrome | Connect, network check, sign, return | Pending evidence |
| Reconnect / refresh | Restore safe pending state without duplicate broadcast | Pending evidence |

Retain device model, OS, browser version, wallet version, date, steps and redacted result. Previously reported owner testing should be retained as owner-reported until a reproducible evidence record is attached.

### 4.4 Failure, retry and duplicate-payment test matrix

| Scenario | Expected result |
|---|---|
| Invalid credential | Denied |
| Expired or revoked credential | Denied |
| Inactive / paused agent | Denied |
| Cross-organization request | Denied |
| Amount exceeds policy limit | Denied or approval required, per policy |
| Recipient not allowlisted | Denied |
| Self-approval attempt | Denied |
| Approval expired or consumed | Denied |
| Changed amount / recipient after approval | Previous approval invalidated |
| Wrong network or source account | Signing / XDR validation rejected |
| Malformed or modified XDR | Rejected |
| Duplicate idempotency key | One logical payment only |
| Submission timeout | Pending / safely recover original transaction outcome |
| Horizon unavailable | Pending verification; bounded retry |
| Failed Stellar transaction | Failed, not confirmed |
| Amount / destination mismatch | Reconciliation mismatch |
| Emergency freeze | Execution blocked |

### 4.5 Automated end-to-end coverage

Automate the highest-risk cross-module journeys:

- Agent credential and scope enforcement.
- Policy limits and concurrent reservations.
- Distinct approver enforcement and approval invalidation.
- Wallet/XDR binding to approved intent.
- Idempotent submission and uncertain network outcomes.
- Horizon verification and mismatch handling.
- Reconciliation idempotency and audit-chain integrity.

CI should run deterministic tests without broadcasting real payments. A separate explicitly controlled Testnet witnessed run should provide live network evidence.

## 5. Suggested GitHub evidence structure

Use this structure as evidence is produced:

```text
docs/
└── evidence/
    └── end-to-end/
        ├── README.md
        ├── PAYMENT-WORKFLOW.md
        ├── AGENT-IDENTITY-EVIDENCE.md
        ├── POLICY-DECISION-EVIDENCE.md
        ├── HUMAN-APPROVAL-EVIDENCE.md
        ├── WALLET-SIGNING-EVIDENCE.md
        ├── STELLAR-EXECUTION-EVIDENCE.md
        ├── HORIZON-VERIFICATION-EVIDENCE.md
        ├── RECONCILIATION-EVIDENCE.md
        ├── FAILURE-AND-RECOVERY-TESTS.md
        ├── BROWSER-MOBILE-COMPATIBILITY.md
        └── JUDGE-DEMO-RECORD.md
```

Create evidence records only when the corresponding run or test exists. Clearly label evidence as automated test, live witnessed, owner-reported, historical or pending. Never fabricate IDs, transaction hashes, timestamps, device results or reviewer sign-offs.

## 6. Final acceptance checklist

| Gate | PASS condition |
|---|---|
| Agent initiation | A real authenticated agent creates an intent |
| Identity | Credential, scope, status and tenant checks pass |
| Policy | Limits, allowlist, freeze and concurrency controls enforce correctly |
| Human approval | Required distinct approver authorizes the exact intent |
| Wallet signing | Wallet owner signs the matching transaction |
| Stellar execution | Authorized signed transaction is submitted |
| Horizon verification | Exact transaction and payment operation are independently confirmed |
| Reconciliation | Internal and external records match |
| Security | Unauthorized and duplicate execution paths are blocked |
| Evidence | All stages are correlated and reproducible |

**Release rule:** If any required stage fails, the payment must not be marked `RECONCILED`. Keep the system in the correct pending, failed or mismatch state and preserve the audit evidence.

## 7. Current verification boundary

The repository's existing module tests, deployments and historical Testnet transfers are useful evidence, but they do not alone prove a fresh end-to-end agent-originated governed payment. The complete witnessed workflow, clean authenticated judge walkthrough, reproducible browser/mobile matrix and external review evidence remain open until actual results are attached.

Current scope remains Stellar Testnet and native XLM. Mainnet, USDC, cross-chain settlement and production custody are not claimed by this document.

## 8. Judge-facing summary

AION X is designed so an AI agent can initiate a payment request without possessing unilateral authority over funds. Identity controls establish which agent is acting; deterministic financial policies constrain what it may request; a distinct human authorizes when required; the wallet owner independently signs; Stellar executes; Horizon independently verifies; and reconciliation links the external settlement to the internal audit record.

**AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.**
