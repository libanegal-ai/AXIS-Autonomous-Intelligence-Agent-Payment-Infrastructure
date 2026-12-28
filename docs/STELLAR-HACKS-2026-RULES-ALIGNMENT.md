# AION X — Stellar Hacks: Full Orbit 2026 Rules Alignment

**Document date:** 28 December 2026  
**Purpose:** Map the submitted AION X project and public repository to the Official Rules supplied by the project owner (last updated 9 December 2026).  
**Status:** Documentation-based self-assessment; not an Organizer determination, legal opinion, eligibility confirmation or guarantee of judging outcome.

## 1. Submission requirements

| Official rule area | AION X alignment | Evidence / action |
|---|---|---|
| DoraHacks registration and submission before deadline | Project owner reports the AION X entry has already been submitted. | Preserve the submitted entry; verify its final status and timestamp on DoraHacks. |
| Public source repository | Repository is public. | [AION X GitHub repository](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure). |
| Runs on Stellar Testnet or Mainnet | Successful human-controlled Stellar Testnet payment demonstrations are documented. | Public transaction hashes and independent Stellar network links in README. |
| Contract IDs or transaction hashes | Six exact transaction hashes are currently published in the repository evidence index. Several entries are labelled owner-reported because this documentation update did not perform a fresh live Horizon check. Project owner reports seven successful transfers in total. | Do not describe all six as freshly network-verified; preserve the owner-reported labels until each hash is independently checked. |
| Clear run instructions or live link | Local API quickstart is included in this branch at `docs/API-LOCAL-QUICKSTART.md`; it documents local development only and does not claim an active public demo. | Ensure the quickstart is visible from the judged default branch or provide a valid public live demo link; do not claim a live service if unavailable. |
| Work created during the submission period | The project owner states the project work was developed during the hackathon window. | Retain dated commits, PRs and transaction evidence; Organizer/judges make the final determination. |
| Original work / lawful third-party materials | No blanket license or originality conclusion is asserted here. | Review dependency, asset and dataset licenses; retain attribution and license notices. |
| No secrets or private keys in public repository | Security principle is documented; this file does not constitute a complete secret scan. | Run repository secret scanning and inspect history before deadline. Rotate any exposed credential immediately. |

## 2. Judging rubric alignment

The rubric below is the official 100-point structure. The notes describe what judges can verify, not promised points.

### Working Product — 30 points
- Public repository and reproducible setup instructions.
- Working API / identity implementation and test evidence where visible on the judged branch.
- Human-controlled Stellar Testnet payment demonstrations with independently verifiable transaction hashes.
- Clearly distinguish payment demonstrations from an end-to-end agent-governed payment product.
- To substantiate the core “Agent Wallet with Real Limits” direction, provide working code and tests for agent-originated payment intents, deterministic spending policies, exact-parameter human approval, wallet-owner signing and independent settlement verification. These capabilities must not be claimed complete until demonstrated.

### Innovation — 25 points
- Focus on the governed agent-payment boundary: agent request, policy decision, human authorization, wallet-owner signing and independent verification.
- Explain how AION X differs from a generic wallet or simple blockchain transfer demo.
- Treat x402, MPP, cross-chain treasury, passkey smart accounts and advanced cryptography as future work unless implemented and demonstrated.

### Market Fit — 25 points
- Identify initial users and concrete problems: developers integrating agent payments, businesses controlling machine-initiated spend, and organisations needing auditable payment workflows.
- Describe the initial Stellar Testnet scope honestly; do not imply production customers, revenue, integrations or regulatory approvals without evidence.
- Explain a credible path from Testnet prototype to a reviewed, limited production pilot.

### Code Quality — 20 points
- Provide a clear architecture, readable code, reproducible setup and meaningful automated tests.
- Keep secrets out of source, logs and model prompts.
- Demonstrate authorization, idempotency, replay protection, error handling and ledger reconciliation in tests before claiming those controls are implemented.
- Separate implemented modules from proposed architecture and roadmap.

## 3. Evidence publication checklist

- [ ] Confirm the DoraHacks submission page links to the correct public repository and current demo / documentation.
- [ ] Confirm the judged default branch contains the final material intended for evaluation.
- [ ] Publish a transaction evidence index containing each exact hash, network, asset, amount, status, ledger and timestamp.
- [ ] Verify every listed hash independently against Stellar Horizon or another authoritative Stellar explorer.
- [ ] If seven transfers are cited, publish and verify all seven hashes; otherwise state exactly how many are publicly evidenced.
- [ ] Ensure the quickstart works from a clean environment using a disposable local/test database only.
- [ ] Run the documented build, typecheck and test commands and publish truthful results.
- [ ] Scan the repository and commit history for secrets, private keys and credentials.
- [ ] Check third-party dependency and asset licenses and required attributions.
- [ ] Ensure all roadmap items are labelled proposed / planned / under validation unless code and tests prove completion.
- [ ] Ensure the submission description, README, demo and technical documents make consistent claims.

## 4. Eligibility and prize verification — owner-only checks

These are personal/team eligibility matters and cannot be verified from public code. The project owner must review the Official Rules and answer truthfully through the official platform/process:

- [ ] Each required participant meets the minimum age and age-of-majority conditions.
- [ ] No participant is a prohibited Organizer/Sponsor/judge staff member or covered family/household member.
- [ ] No participant is a restricted or sanctioned person, and no participant is located in or ordinarily resident in a comprehensively sanctioned jurisdiction.
- [ ] Participation does not violate an employer, university or other binding agreement.
- [ ] Holding or using the relevant crypto asset and receiving a prize is lawful for the participant and does not require an authorization they lack.
- [ ] If selected as a potential winner, the payee can complete the Organizer's official identity, sanctions, tax and wallet-control verification within the stated deadline.
- [ ] The nominated Stellar address is controlled by the designated payee and can receive the prize; required memo/payment instructions are followed.

Do not post identity documents, selfies, private addresses, tax identifiers, wallet secrets or other sensitive verification data in this repository or in public issue comments. Complete any required checks only through the official verification provider and official Organizer instructions.

## 5. Prize and publicity terms

- The prize pool and award amounts are subject to the Official Rules, winner verification and Organizer decisions.
- Prize payments are in XLM; the value in fiat currency may change with the market price at payment time.
- Taxes and reporting obligations remain the winner's responsibility.
- The rules grant the Sponsor and Organizer a limited non-exclusive promotional/display license for submission materials as described in the Official Rules. Public submissions are not confidential.
- DoraHacks is the submission platform; do not describe DoraHacks, Stellar Development Foundation or the Organizer as endorsing AION X.

## 6. Release and submission safeguards

- A successful Testnet transaction is not proof of autonomous agent execution, production readiness, security certification or regulatory approval.
- Do not merge wallet integration changes or deploy to production solely to improve a hackathon score. Existing release gates remain: PostgreSQL-backed endpoint integration tests, real desktop/mobile wallet compatibility including WalletConnect return-to-app, and independent security review.
- Do not modify the already-submitted DoraHacks entry without an explicit project-owner decision.
- A Draft pull request is not the same as content merged into the judged default branch. Confirm the exact repository branch and commit visible to judges before the deadline.
- Judges and the Organizer retain final authority over eligibility, compliance and scoring.

## 7. Overall assessment

AION X can be made **documentation-aligned** with the supplied Official Rules by maintaining a public repository, verifiable Stellar Testnet evidence, reproducible instructions, truthful implementation boundaries and a clear mapping to the judging rubric.

This document does not establish 100% legal eligibility, technical completion, score attainment or prize entitlement. Those depend on evidence, participant-specific facts, the final submitted build and Organizer/judge verification.
