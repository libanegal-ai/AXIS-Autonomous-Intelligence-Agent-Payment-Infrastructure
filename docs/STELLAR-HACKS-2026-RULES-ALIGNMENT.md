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
| Contract IDs or transaction hashes | **12 complete 64-character hashes** are published in `AION-X-TESTNET-EVIDENCE.md` and returned `successful: true` when independently checked against Stellar Horizon Testnet at `2026-12-29T18:23:00Z` (**3,143.0000000 XLM** total). | Links verified against `horizon-testnet.stellar.org`. Transfers prove Testnet settlement, not end-to-end autonomous agent initiation. |
| Clear run instructions or live link | Local API quickstart is at `docs/API-LOCAL-QUICKSTART.md`. Live HTTP 200 verified at `2026-12-29T18:22Z` for `aion-x-api-knbr.onrender.com/v1/health`, `aion-x-demo.onrender.com`, and `aion-x-full-orbit.onrender.com`. | Ensure the judged default branch contains the intended integrated code (currently in Draft PR #71). |
| Work created during the submission period | The project owner states the project work was developed during the hackathon window. | Retain dated commits, PRs and transaction evidence; Organizer/judges make the final determination. |
| Original work / lawful third-party materials | No blanket license or originality conclusion is asserted here. | Review dependency, asset and dataset licenses; retain attribution and license notices. |
| No secrets or private keys in public repository | Regex scan of the working tree and full Git history (`2026-12-29`) found no Stellar secret seeds (`S...`), private keys, GitHub/AWS/Slack tokens, or real database credentials (only placeholder values in `.env.example` and quickstart docs). | Keep GitHub secret scanning enabled and rotate any credential if ever exposed. |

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
- [ ] Confirm the judged default branch contains the final material intended for evaluation (merge reviewed PR #71 or explicitly direct judges to the integration branch).
- [x] Publish a transaction evidence index containing each exact hash, network, asset, amount, status, ledger and timestamp (`AION-X-TESTNET-EVIDENCE.md`).
- [x] Verify every listed hash independently against Stellar Horizon Testnet (`12 / 12` checked at `2026-12-29T18:23:00Z`).
- [x] Recover previously partial hashes `#9` and `#10` and align counts across README, runbook and evidence index.
- [ ] Ensure the quickstart works from a clean environment using a disposable local/test database (verified `prisma validate`, `prisma generate`, `typecheck`, `build` and `9/9` identity unit tests locally on `main`; full DB-backed clean-clone run by a second person remains open).
- [x] Run the documented build, typecheck and identity unit test commands on `main` (`prisma validate` PASS, `typecheck` PASS, `build` PASS, `test:identity` 9/9 PASS; `apps/api` dependency audit flagged 4 high advisories in `prisma` CLI transitive chain).
- [x] Scan the repository and commit history for secrets, private keys and credentials (clean at `2026-12-29`).
- [ ] Check third-party dependency and asset licenses and required attributions (and resolve or document the 4 high advisories reported by `npm audit` in `apps/api`).
- [x] Ensure roadmap items are labelled proposed / planned / under validation unless code and tests prove completion.
- [x] Ensure README, runbook and evidence index make consistent claims about the 12 Testnet transactions and current `main` vs PR #71 scope.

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
