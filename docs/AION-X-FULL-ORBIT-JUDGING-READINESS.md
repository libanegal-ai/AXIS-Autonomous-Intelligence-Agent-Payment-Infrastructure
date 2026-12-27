# AION X — Full Orbit Judge Readiness

**Updated:** 2026-12-28  
**Verified candidate:** `017dcb0b708821111e1c8c36fc916f5e8ca82994`  
**Repository:** `libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure`  
**Owner:** Axis Ledger Lab Ltd  
**Status:** Implemented candidate; live demonstration and external validation gates remain open.

## 1. Executive assessment

AION X provides a constrained agent-to-payment workflow on Stellar Testnet. Agent identity and short-lived, least-privilege credentials are organization-scoped. Agents can create payment intents only. Existing payment policy, distinct human approval, wallet-owner signing, Stellar submission and independent Horizon reconciliation remain separate controls.

The current GitHub candidate has three successful exact-head GitHub Actions workflows:

| Workflow | Run ID | Result |
|---|---:|---|
| AION X API identity checks | 52171925225 | SUCCESS |
| AION X demo build | 52171925149 | SUCCESS |
| AION X Validation | 52171925187 | SUCCESS |

The validation workflow includes Prisma validation/client generation, isolated CI migrations, schema-diff verification, API build/typecheck, identity and wallet-link unit tests, payment unit and PostgreSQL integration tests, wallet-link PostgreSQL integration tests, and an isolated staging Docker image build.

These are CI results on the exact SHA above. They do not prove live device compatibility, an independently witnessed end-to-end payment, customer demand, or an independent security review.

## 2. Current implementation evidence

### Agent identity and credentials

- Organization-scoped agent creation and listing.
- New agents start PAUSED.
- OWNER/ADMIN can activate, pause or permanently revoke agents.
- One-time credential issuance; metadata-only listing and credential revocation.
- Fixed least-privilege scope: `payments:intents:create`.
- Credential token is hashed at rest and displayed once.
- Credentials are bound to one organization and agent, expire, are rate-limited, and are rejected for paused/revoked agents.
- Agent lifecycle and credential events are written to the organization audit hash chain.
- Browser UI keeps the newly issued token in page memory only.

### Payment governance

- Agent credential can submit a payment intent only.
- The sponsor/requester is attributed to the intent and cannot approve their own request.
- A separate authorized human must approve.
- The wallet owner explicitly signs in the wallet; AION X does not receive the private key.
- Submission and Horizon reconciliation remain separate from agent authentication.
- Test environment is Stellar Testnet with native XLM.

### Verified Testnet evidence boundary

The repository records successful human-wallet-signed Testnet payments and transaction hashes. Those transactions must not be described as autonomous agent-executed payments unless the exact transaction is linked to the AION X agent intent, policy decision, distinct approval, wallet signature, hash reservation and reconciliation evidence. The six-transaction evidence register includes five known amounts totalling 32 XLM and one amount not supplied; the reported seventh transfer and 73 XLM balance difference remain unreconciled in the reviewed record.

## 3. Current PR and release status

- PR #44: open, ready for review; consolidated Testnet evidence.
- PR #45: open, draft; judge guide and market-fit validation plan.
- PR #46: open, ready for review; agent identity, credentials and runtime. It is stacked on PR #45.
- Review/dependency order remains #44 → #45 → #46. Do not merge the child before its base is resolved and the final combined diff is reviewed.
- No merge, production deployment, Mainnet use or custody change is included in this readiness update.

## 4. Rubric-aligned score target

The official rubric has four criteria: Working Product (30), Innovation (25), Market Fit (25), and Code Quality (20). The target below is a stretch acceptance target, not a current score or guaranteed judge result.

| Criterion | Target | Evidence required to justify target |
|---|---:|---|
| Working Product | 29/30 | Clean-clone run; one witnessed agent-originated Testnet payment from intent through policy, distinct approval, wallet signing, submission and Horizon reconciliation; negative-path tests; desktop and mobile wallet evidence |
| Innovation | 24/25 | Judge-visible demonstration of agent identity, narrowly scoped credentials, sponsor attribution, approval separation, revocation and independent settlement verification; clear comparison with ordinary wallet/API integrations |
| Market Fit | 25/25 | Genuine target-user interviews, observed usability/pilot session, documented objections and measurable outcomes, and evidence of repeat-use or willingness to enter a paid evaluation |
| Code Quality | 20/20 | Exact-head CI green; reproducible clean-clone run; final PR review; independent security review; no unresolved Critical/High findings; remediation and retest evidence |
| **Stretch target** | **98/100** | **All evidence above independently reviewable by judges** |

A score of 98 cannot be claimed from source code or CI alone. Market-fit points require actual user evidence; external-security points require an actual independent review; Working Product points require a witnessed live flow. Never fabricate interview notes, pilot outcomes, reviewer findings, wallet test results or endorsements.

## 5. Mandatory judge walkthrough

Record the exact commit SHA, UTC timestamp and sanitized evidence for each step:

1. Clone the public repository and follow README setup instructions from a clean environment.
2. Start the API and demo against a dedicated disposable PostgreSQL database.
3. Sign in as OWNER/ADMIN and create an agent; confirm its initial PAUSED state.
4. Activate the agent and issue a credential; capture the one-time display without exposing it publicly.
5. Confirm credential metadata listing never returns the secret.
6. Submit an agent-originated payment intent using the credential.
7. Demonstrate wrong-organization, wrong-agent, paused-agent, revoked-token, expired-token and rate-limit rejection.
8. Demonstrate a policy-blocked or over-limit request.
9. Confirm the sponsor/requester cannot approve the same intent.
10. Approve using a different authorized human.
11. Have the wallet owner inspect and sign the exact approved transaction locally.
12. Submit to Stellar Testnet and independently verify the matching transaction and payment operation through Horizon.
13. Confirm the internal record is reconciled only after authoritative network verification.
14. Demonstrate credential revocation and verify subsequent requests are rejected.

A successful Testnet transaction alone is not proof that the entire governed AION X path worked. Link the agent ID, intent ID, approval records, transaction hash and reconciliation record.

## 6. Market validation required

Target segments:
- Developers building tool-using or commerce AI agents.
- Fintech/payment orchestration teams.
- Treasury and operations teams managing approvals, limits and reconciliation.
- Wallet and developer-platform teams integrating Stellar.

Minimum evidence pack:
- Five or more real discovery interviews, with consent and permissioned notes.
- At least one observed prototype usability session or pilot.
- Actual workflow pain, current workaround, objections and security requirements.
- Measured outcomes: setup time, successful governed-payment rate, policy-block accuracy, approval time, reconciliation match rate, duplicate prevention and repeat usage.
- Evidence of willingness to test further or pay; interest is not revenue.
- A documented decision based on positive and negative findings.

No customer logos, quotes, pilot claims, commitments or revenue may be invented.

## 7. Independent security review

The four external reviewers identified by the project owner must review the same exact candidate SHA or explicitly record the SHA they reviewed. The report should cover authentication/MFA, authorization and tenant isolation, credential lifecycle, replay/rate limits, payment policy, approval separation, wallet domain/challenge binding, transaction integrity, Stellar/Horizon failure modes, audit integrity, secrets, dependencies and deployment configuration.

Required outputs:
- Reviewer identity/independence and review date.
- Exact commit SHA and scope/exclusions.
- Findings with severity, impact and reproduction steps.
- Remediation commit references.
- Retest evidence and final PASS / CONDITIONAL PASS / FAIL recommendation.

No unresolved Critical or High finding may pass the release gate. Do not describe the project as audited or certified before the report exists.

## 8. Final acceptance checklist

- [ ] PR stack reviewed and merged in dependency order by authorized maintainers.
- [ ] Final combined diff independently reviewed.
- [x] Exact candidate SHA has green demo, identity and full validation workflows.
- [ ] Clean-clone run completed by someone other than the implementer.
- [ ] Live agent-originated payment completed and independently witnessed end-to-end.
- [ ] Desktop wallet compatibility evidence recorded.
- [ ] Mobile wallet compatibility and return-to-app evidence recorded.
- [ ] Five genuine user interviews documented.
- [ ] At least one real usability session or pilot measured.
- [ ] Independent security review completed on a named SHA.
- [ ] Critical/High findings remediated and retested.
- [ ] Final judge submission points to the exact repository SHA, run instructions and verifiable Testnet evidence.

## 9. Security and scope boundary

AION X remains a Testnet demonstration. Agent credentials cannot approve, sign, broadcast, reconcile, link wallets or access private keys. No Mainnet, real-money custody, autonomous signing, production readiness, regulatory approval or security certification is claimed. Any such expansion requires a separate explicit decision and appropriate engineering, legal and security validation.


## Execution pack

See [FULL-ORBIT-98-EXECUTION-PACK.md](FULL-ORBIT-98-EXECUTION-PACK.md) for the operational evidence checklist and evidence ledger.
