# AION X — Technical Hardening Record

**Date:** 29 December 2026  
**Deployment target:** Render Full Orbit demo  
**Branch:** `submission/full-orbit-final-ready`

## Changes committed

- Added `apps/demo/vite.config.ts` to split the Stellar SDK and Varial wallet provider into separately cached JavaScript chunks. This is a build-output optimization only; it does not change wallet permissions, signing, transaction construction or network behavior.
- Updated `.github/workflows/full-orbit-demo.yml` on the demo branch to run for `submission/full-orbit-final-ready`.
- Added a CI JavaScript chunk budget check that fails if any emitted JavaScript file exceeds 500 KiB.
- Added a dependency-audit severity gate: high and critical advisories fail CI; lower-severity findings are printed with fix availability for review.

## Dependency advisory disposition

The latest successful demo CI run before these changes reported two moderate findings: `@stellar/varial-sdk` and `semver`. Its audit summary reported `fixAvailable=false` for both. No forced override, SDK major upgrade, or lockfile substitution was applied because the audit did not offer a safe automatic fix and changing wallet SDK versions without compatibility testing could break the signing integration.

These moderate findings remain open for upstream remediation or a separately tested dependency update. The new CI gate does not hide or claim to resolve them; it blocks high/critical severity.

## Acceptance boundary

- Build and chunk-budget status must be read from the GitHub Actions run for the hardening commit before calling the optimization verified.
- Render deployment status must be read from the Render service after the branch deployment completes.
- **The project owner performs the live wallet test.** The owner must connect their own wallet, review the exact transaction and sign it explicitly. No automated test, CI workflow, assistant, API token or agent credential may sign or broadcast on the owner's behalf.
- The remaining witnessed acceptance run must connect the API-created agent payment intent, policy result, distinct human approval, owner wallet signature, Stellar Horizon transaction and API reconciliation status.

## Security invariants preserved

- Agent credentials create payment intents only.
- Agent credentials cannot approve, sign, broadcast, reconcile or access wallet keys.
- Human approval remains distinct from requester identity.
- Wallet-owner signing remains explicit and external to the API.
- Stellar Testnet and native XLM only; no Mainnet or production custody claim.
