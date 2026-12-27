# AION X — 98/100 Execution Pack

This is an evidence-gated execution checklist for pursuing the 98/100 stretch target in Stellar Hacks: Full Orbit. It is not a claim that AION X currently has 98 points.

## Priority 1 — prove the working product

**Owner action required:** run the demo from a clean clone and have a second person witness the full lifecycle.

- [ ] Record the exact Git commit SHA and UTC time.
- [ ] Use a dedicated disposable PostgreSQL database.
- [ ] Create and activate an organization-scoped agent.
- [ ] Issue a one-time credential and confirm list endpoints do not expose the token.
- [ ] Create an agent-originated payment intent using the credential.
- [ ] Show policy evaluation and a policy-blocked negative case.
- [ ] Prove sponsor self-approval is rejected.
- [ ] Approve with a different authorized human.
- [ ] Sign the exact approved transaction in the wallet.
- [ ] Submit to Stellar Testnet.
- [ ] Verify the transaction and matching operation through Horizon.
- [ ] Show intent ID, approval IDs, transaction hash and reconciliation result together.
- [ ] Revoke the credential and prove subsequent use is rejected.

Do not substitute an unrelated manually signed Testnet transfer for this end-to-end proof.

## Priority 2 — wallet compatibility

- [ ] Desktop: browser, OS, wallet name/version, connect, SEP-53 link, sign, submit and return.
- [ ] Mobile: device, OS, browser, wallet version, deep-link handoff, return-to-app/resume, sign and submit.
- [ ] Record failures and retests, not just successful screenshots.
- [ ] Redact addresses or identifiers where publication is not required; never record seed phrases, private keys, recovery codes or bearer tokens.

## Priority 3 — market-fit proof

Complete at least five genuine interviews across agent developers, payment/fintech operators, treasury/operations and Stellar ecosystem developers. Record consent, actual current workflow, frequency and cost of pain, existing workaround, objections, security needs and next action.

Run at least one observed usability session or pilot. Record actual setup time, completion rate, policy-block accuracy, approval time, reconciliation accuracy, duplicate count and repeat-use intent. A verbal compliment or expression of interest is not a pilot or revenue.

## Priority 4 — independent security review

Ask independent reviewers to assess the exact commit SHA and document scope, findings, severity, reproduction, remediation and retest. Cover identity/MFA, tenant isolation, credential storage/expiry/revocation, replay and rate limits, policy and approval separation, wallet linking/domain binding, transaction integrity, Horizon reconciliation, audit logs, secrets, dependencies and deployment.

Release gate: no unresolved Critical or High findings. Do not claim an audit, certification or assurance before evidence exists.

## Priority 5 — release and judge handoff

- [ ] Resolve PR dependencies in order #44 → #45 → #46; review the final combined diff.
- [ ] Run all CI workflows on the final submission SHA.
- [ ] Run the clean-clone guide from a separate environment.
- [ ] Attach the sanitized end-to-end video or live demonstration link.
- [ ] Provide Testnet transaction hash and Horizon link tied to the agent intent.
- [ ] Ensure README states prerequisites, environment variables, exact commands and known limitations.
- [ ] Ensure every incomplete or mocked feature is labelled honestly.

## Evidence ledger

| Evidence item | Exact SHA / reference | Status | Reviewer / date |
|---|---|---|---|
| Exact-head CI | `017dcb0b708821111e1c8c36fc916f5e8ca82994` | PASS — three workflows | GitHub Actions, 2026-12-28 |
| Clean-clone run | — | NOT YET EVIDENCED | — |
| Agent-to-Horizon live walkthrough | — | NOT YET EVIDENCED | — |
| Desktop wallet matrix | — | NOT YET EVIDENCED | — |
| Mobile wallet matrix | — | NOT YET EVIDENCED | — |
| Five user interviews | — | NOT YET EVIDENCED | — |
| Observed usability/pilot | — | NOT YET EVIDENCED | — |
| Independent security review | — | NOT YET EVIDENCED | — |
| Remediation/retest | — | NOT YET EVIDENCED | — |

## Non-negotiable honesty rule

Never change a checklist item to PASS without an artifact, exact commit, test output, transaction reference, participant evidence or signed reviewer report that supports it. The judging rubric rewards what can be run and verified; unsupported claims can damage eligibility and credibility.
