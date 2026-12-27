# Stellar Hacks: Full Orbit — AION X Submission Readiness

**Project:** AION X — AI Agent Wallet & Payment Infrastructure  
**Developer / organisation:** Axis Ledger Lab Ltd  
**Target network:** Stellar Testnet  
**Status:** Submission preparation; not a claim of eligibility, judging acceptance, production readiness or security certification.

## 1. Official submission requirements

The hackathon listing requires a public source repository with a clear README, a project that runs on Stellar Testnet or Mainnet with transaction hashes or contract IDs, and reproducible run instructions or a live link. Judges may clone, build and run the project. Only work completed during the official submission period is scored. See the official [DoraHacks hackathon page](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) and [Official Rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules).

## 2. Evidence currently available

- Public repository: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- Browser demo code: `apps/demo`, using Stellar SDK and wallet SDK integrations.
- Network in the demo: Stellar Testnet; native XLM only.
- Demo payment flow: local demo checks, connected wallet, human wallet signature, Testnet submission and Horizon verification.
- Wallet linking API: SEP-53 challenge/signature verification, account/organization binding, one-time challenges, audit events and database-backed rate limits are implemented on an open pull request.
- A user-reported Testnet transfer hash exists, but a manually wallet-signed transfer is not evidence of autonomous AION X agent execution. Attach a transaction hash only after independently confirming it in Stellar Horizon or Stellar Expert and confirming that it belongs to the submitted demo.
- No contract ID is currently claimed; this demo uses native Stellar payments rather than a Soroban contract.

## 3. Outstanding technical release gates

Items below are tracked against the latest verified engineering state. Completed items have CI evidence tied to the exact commits named; remaining items still require human/device access or independent review:

- [x] Real HTTP-to-PostgreSQL wallet-link integration suite passed on commits `9aa6729e5aad003cfd2def53b5dd0ff6163bf4fc`, `3c2d91c7d7856b05c1ebb1d58d923d696b80d54c`, `5485171903a656ae9420813e6d17e0a7dbeb233f` and latest PR #23 head `a19fea7039c33fe4edf8b2a41101ef96b674cbb0` (workflow runs `52116205381`, `52117957662`, `52118054662`, `52118238306`). The latest run completed successfully after rerunning a job that had been cancelled before checkout.
- [x] Confirm core challenge persistence, SEP-53 proof verification, replay/concurrency handling, expiry, organization boundary checks, rate limiting, audit rollback and audit-chain integrity in the PostgreSQL integration suite.
- [ ] Complete live desktop Varial wallet signing test, with reproducible evidence.
- [ ] Complete live iPhone/Varial Mobile WalletConnect connect, sign-message, transaction-sign and return-to-app test.
- [x] Refreshed mobile PR #27 created on the API branch with WalletConnect v2, XSS-safe rendering, environment example and mobile documentation. Earlier mobile PRs #24 and #25 were superseded and closed; PR #27 is the active candidate; PR #26 remains open as a superseded comparison candidate until PR #27 code review is complete.
- [x] Demo build workflow `52119035461` passed on PR #27 source head `92af148670d67c947792be4b74cef65cacd7d6bf` (27 December 2026). Dependency installation and TypeScript/Vite production build succeeded. A later code fix to optional WalletConnect signerAddress handling now requires a fresh CI run. This does not prove live wallet compatibility.
- [ ] PR #27 is based on the latest API branch (ahead 12, behind 0, no divergence). Its initial demo build passed, but a later signerAddress guard fix requires a fresh CI build. PR #26 remains open and is not the preferred refreshed candidate.
- [ ] Complete live desktop and iPhone/Varial Mobile WalletConnect compatibility tests, including message signing, transaction signing and return-to-app. No live mobile compatibility result is claimed.
- [x] Verify that a public Testnet demo deployment is live: https://aion-x-demo.onrender.com, Render deployment `dep-dcognsmc6qcc7385ouu0`, commit `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` (Render status `live`, 27 December 2026).
- [ ] Deploy the final reviewed PR #23 + refreshed PR #27 combined code state. The current live commit predates the latest API integration-test fixes and does not prove end-to-end compatibility with the updated API.
- [ ] Perform independent security review before any production use. Keep production database untouched and do not apply migrations to it as part of hackathon testing.
- [ ] Do not claim autonomous agent spending: the current demo's policy checks are browser-local, and the human-controlled wallet signs the transaction. A wallet-link proof establishes address control, not spending authority.

## 4. DoraHacks submission checklist

- [ ] Register / sign in to DoraHacks and create the BUIDL before the official countdown reaches zero.
- [ ] Enter the public repository URL and ensure the exact branch/commit to be judged is clear.
- [ ] Include the live demo URL only after verifying that it serves the exact submitted commit.
- [ ] Include one or more independently verified Stellar Testnet transaction hashes generated by the submitted demo, with amount, asset, network and purpose described accurately.
- [ ] Add the final commit SHA and a concise list of what was built during the submission period.
- [ ] Confirm the README's setup steps and environment-variable names match the code.
- [ ] Ensure no secrets, private keys, seed phrases, MFA codes, recovery codes, real customer data or private endpoint credentials are present in the public repository.
- [ ] Check third-party dependency and asset licences and preserve required notices.
- [ ] State unfinished, mocked and browser-local capabilities honestly.
- [ ] Submit before the official DoraHacks deadline; the platform countdown is authoritative.

## 5. Participant / payee eligibility — requires human confirmation

The project owner must personally confirm the Official Rules' age, residence, sanctions, crypto legality, conflict-of-interest and contractual requirements. These facts cannot be inferred from source code or confirmed by an engineering test. If selected as a potential winner, the named payee must complete the Organizer's identity, sanctions, tax and Stellar-address verification within the stated deadline.

## 6. Suggested concise project description

AION X is an experimental Stellar Testnet wallet and payment-control demo for AI-agent workflows. It demonstrates a human-governed path from payment intent through local policy checks, wallet-controlled signing and independent on-chain verification. The API prototype adds organization-bound wallet ownership verification using SEP-53 signed challenges, one-time challenge consumption, rate limiting and audit evidence. The current demo uses native XLM on Testnet only; it does not provide autonomous access to private keys or claim production custody, production authorization, or a security certification.

## 7. Final status rule

A checkbox may be marked complete only when a reviewer can reproduce it from the submitted public commit, live demo or on-chain record. A successful manual wallet transfer alone does not prove agent autonomy. A build passing alone does not prove the application works end to end.
