# AION X Wallet-Linking Release Completion Plan

**Status:** Engineering work plan — not a release approval  
**Scope:** PR #23 (SEP-53 wallet-linking API) and dependent PR #27 (WalletConnect v2 mobile demo)  
**Network:** Stellar Testnet only  
**Production data:** Must remain untouched until all release gates are approved.

## Current verified baseline

- Documentation refreshed on 27 December 2026. Latest observed PR #27 head after the refresh is `e2a6c9fa4e10bd40ad1da76a4c1b865df9f52dd3`; the latest comparison is 20 commits ahead and 0 behind the API base. The most recent successful demo build remains workflow `52119588953` on source-code head `4a90a2ee07138e6545078623e7464d770c86ccdd`; intervening changes were documentation-only. GitHub currently reports PR #27 as open, Draft and mergeable, but this is not release approval.

- PR #23 is open and Draft. Its wallet-link service uses Stellar SDK SEP-53 `verifyMessage`, five-minute challenges, one-time challenge consumption, organization/user binding, transactional audit writes, and PostgreSQL-backed rate limiting.
- PR #27 is the refreshed mobile candidate. Earlier mobile PRs #24 and #25 were superseded and closed; PR #26 remains open as a comparison candidate, while PR #27 is the preferred candidate. PR #27 adds WalletConnect v2, XSS-safe rendering, environment configuration and a demo-build workflow. The latest source-code head `4a90a2ee07138e6545078623e7464d770c86ccdd` passed demo build workflow `52119588953`; subsequent commits updated documentation only (27 December 2026); live desktop/mobile compatibility remains unverified.
- PR #27 is based directly on API head `a19fea7039c33fe4edf8b2a41101ef96b674cbb0`; the latest GitHub comparison reports 19 commits ahead and 0 behind, with no divergence. Demo build workflow `52119588953` passed on current PR head `4a90a2ee07138e6545078623e7464d770c86ccdd`. This proves dependency installation and TypeScript/Vite production build only, not live wallet compatibility.
- **Real endpoint-to-PostgreSQL integration is verified on code commits:** workflow `52116205381` passed on `9aa6729e5aad003cfd2def53b5dd0ff6163bf4fc`; workflow `52117957662` passed on `3c2d91c7d7856b05c1ebb1d58d923d696b80d54c`; and workflow `52118054662` passed on `5485171903a656ae9420813e6d17e0a7dbeb233f`. Each successful run completed Prisma validation, isolated PostgreSQL migrations, rate-limit SQL verification, Prisma generation, API build, unit tests and the HTTP integration suite.
- The latest PR #23 head observed during this review is `a19fea7039c33fe4edf8b2a41101ef96b674cbb0`. Its first workflow attempt `52118238306` was cancelled during container initialization before checkout; the job was rerun and completed successfully in the same run. All steps passed, including the PostgreSQL HTTP integration suite. This validates the latest observed PR #23 head.
- The integration suite covers persisted challenge creation, real SEP-53 proof verification, wrong-key rejection, replay/concurrent verification, expiry, cross-organization access, PostgreSQL rate limiting, audit rollback on challenge creation/verification/revocation, and audit-chain integrity under concurrent events. Some negative-input and full concurrency edge cases in WP1/WP2 remain to be added; do not overstate the suite as covering every listed acceptance case.
- The latest PR #27 demo build workflow `52119588953` passed on source head `4a90a2ee07138e6545078623e7464d770c86ccdd`; later changes in this branch are documentation-only (27 December 2026), after the WalletConnect optional `signerAddress` transaction-signing adjustment. Live wallet sessions remain unverified.
- Render reports the existing demo deployment for commit `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` as `live` at https://aion-x-demo.onrender.com. This deployment predates the latest API/mobile work and is not proof of current end-to-end compatibility.
- No production database migration is authorized by this plan.

## Work packages and acceptance criteria

### WP1 — Real PostgreSQL endpoint integration tests (core suite passed; remaining edge cases open)

Add an integration test suite that starts from a clean, disposable PostgreSQL database and exercises the NestJS HTTP routes through the real Prisma client and real database. Do not mock `WalletLinksService`, `PrismaService`, audit persistence, or rate-limit SQL in this suite.

Required cases:

1. Authenticated organization member creates a challenge; persisted challenge hash, owner, organization, address, network and expiry match the response.
2. Unauthenticated request, missing membership, cross-tenant user, malformed address, wrong network and malformed payload are rejected.
3. A real SEP-53 signature from the matching Stellar keypair verifies and creates exactly one `ConnectedWallet` row.
4. Wrong-key signature is rejected and does not create a wallet link.
5. Challenge replay is rejected; concurrent verification requests yield exactly one success.
6. Expired challenge is rejected; challenge for another user, organization, address or network is rejected.
7. Challenge consumption and wallet creation roll back if the audit write fails.
8. Challenge creation and audit event roll back together if audit persistence fails.
9. Revocation and its audit event commit together; failed audit write rolls back revocation.
10. Revoked wallet can only be reactivated by the original user and organization.
11. PostgreSQL rate limit is shared across independent service instances and returns HTTP 429 after the configured limit.
12. Verify the organization/user composite foreign keys and uniqueness constraints under conflicting concurrent requests.

Verified evidence: the successful workflow runs listed above passed against isolated PostgreSQL. The implemented HTTP suite exercises real NestJS routes and Prisma persistence, including the core challenge, signature, replay, expiry, tenant-isolation, rate-limit and audit-rollback cases. Remaining: add explicit PostgreSQL-backed tests for the other listed negative-input and ownership edge cases before calling the full WP1 matrix complete. The latest observed run on PR #23 head `a19fea7039c33fe4edf8b2a41101ef96b674cbb0` completed successfully after its initial job was cancelled during container initialization.

### WP2 — Transaction and concurrency hardening (partially verified; remaining contention cases open)

- Exercise Prisma serializable-transaction contention and bounded retry behavior. If retry is not implemented, document the observed safe failure response and prove no partial challenge/wallet/audit state remains.
- Verify that simultaneous challenge verification consumes the challenge once only.
- Verify audit-chain sequence allocation under concurrent wallet events; no duplicate sequence or orphaned audit event.
- Verify rate-limit window rollover, cleanup behavior, and concurrent upsert correctness.
- Confirm database indexes and constraints match the Prisma schema and migrations.

### WP3 — WalletConnect compatibility matrix (release blocker; build passed, no live device evidence yet)

Run and record real user-approved tests using test wallets only:

| Environment | Required result |
|---|---|
| iPhone Safari → Varial Mobile | WalletConnect v2 session opens and returns to the dapp |
| Varial in-app browser → WalletConnect | Session opens without broken redirect |
| Desktop browser → Varial extension | Existing connection path still works |
| Unsupported/cancelled connection | Clear recoverable error; no stale connected state |
| Disconnect/revoke | UI and API state remain consistent |
| Wrong network | Explicitly rejected; only Stellar Testnet accepted |

For each successful case record browser/device/app versions, chain identifier (`stellar:testnet`), public address match, session state and sanitized logs. Never record secrets, signatures beyond what is required for test evidence, or private wallet material.

### WP4 — SEP-53 identity proof verification

- Confirm the exact message shown by the wallet is the exact message submitted to the API.
- Confirm Stellar SDK `verifyMessage` is used for SEP-53 (not raw Ed25519 verification over an unprefixed message).
- Confirm address, user, organization, domain, network, nonce and expiry are all bound to the persisted one-time challenge.
- Confirm the API never treats wallet linking as spending permission.
- Confirm public address and verification state are displayed only for the authenticated organization member.
- Add tests for malformed/non-canonical base64 and hex signatures, invalid lengths, expired challenges and wrong-wallet signatures.

### WP5 — Independent security review (release blocker; not yet performed)

Review authentication and organization scoping, session handling, CSRF/CORS, rate limiting, challenge replay, signature verification, audit atomicity, SQL injection resistance, dependency vulnerabilities, XSS, WalletConnect deep links, logging/PII, secrets handling, and transaction authorization boundaries.

All findings must be triaged; critical/high findings must be fixed and retested before release. Record reviewer, scope, date, findings, remediation commits and retest evidence. A dependency audit warning is not itself proof of exploitability, but must be triaged and documented.

### WP6 — PR and deployment sequence

1. Keep PR #23 Draft until WP1 and WP2 acceptance criteria are complete and independently reviewed.
2. Review PR #23 migration/schema/code diff; ensure migration files are not duplicated or applied twice.
3. Merge PR #23 only after CI and independent review gates are satisfied.
4. Keep PR #27 based on the latest API branch; retain its passing build and complete code review and live-device tests before any merge.
5. Complete WP3 live compatibility tests before promoting the demo beyond Testnet.
6. Merge PR #27 only after desktop/mobile matrix, dependency-lockfile CI, code review and security review pass.
7. Keep Render demo on Testnet. Do not run production migrations or enable payment execution as part of wallet-link completion.

### WP7 — Reproducible demo dependencies (open)

- `apps/demo/package.json` adds Wallets Kit with a semver range (`^2.8.0`), but the branch has no `apps/demo/package-lock.json` or npm shrinkwrap file.
- The current workflow uses `npm install`, so dependency resolution is not pinned to a committed lockfile. The passing build proves the resolved dependency set at that run only.
- Before merge, generate and commit the lockfile using the intended Node/npm version, then change CI to `npm ci` and rerun the demo build. Do not fabricate a lockfile or treat this as completed without an actual generated lockfile and passing clean-install CI.

## Evidence checklist

- [x] PostgreSQL endpoint integration CI runs — `52116205381`, `52117957662`, `52118054662` on their recorded code commits
- [x] Concurrent challenge-consumption test output — included in passing HTTP integration suite
- [x] Audit rollback and audit-chain concurrency test output — included in passing HTTP integration suite
- [x] Shared PostgreSQL rate-limit integration test output — included in passing HTTP integration suite
- [x] Fresh successful CI run on current PR #23 head `a19fea7039c33fe4edf8b2a41101ef96b674cbb0` — workflow `52118238306` completed successfully after rerun
- [ ] Remaining WP1 negative-input and ownership edge-case matrix
- [ ] Commit `apps/demo/package-lock.json` and use `npm ci` for deterministic demo dependency installation
- [ ] iPhone Safari / Varial Mobile test record
- [ ] Desktop Varial extension test record
- [ ] Wrong-network and cancelled-session test record
- [ ] Independent security review and remediation record
- [ ] PR #23 merge commit and post-merge CI
- [x] PR #27 demo TypeScript/Vite build on source head `4a90a2ee07138e6545078623e7464d770c86ccdd` — workflow `52119588953` passed; later branch commits changed documentation only
- [x] PR #27 clean base comparison — ahead 20, behind 0, no divergence
- [ ] PR #27 live device matrix and merge commit
- [x] Render deployment commit SHA verified: `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` is reported live
- [ ] Render deployment reviewed against the final approved PR #23 + refreshed PR #27 code state

## Explicit non-goals

This work does not authorize XLM transfers, agent-controlled spending, custody, mainnet use, USDC support, Soroban deployment, or production database migration. Wallet connection and wallet identity verification are not payment authorization.


### WP8 — Wallet session and identity lifecycle review (open)

Static review of the current demo source identified additional live-test and hardening cases that must be recorded before merge:

- The UI stores the connected wallet address/provider in module state. No explicit WalletConnect disconnect, session-expiry, account-change or network-change handler is currently visible in the demo source. Test these transitions and ensure a stale address cannot remain enabled for linking or payment after the wallet session changes.
- The SEP-53 message-link path currently requires `signerAddress === wallet.address`. Confirm that the selected WalletConnect wallet returns this field for `signMessage`; if the SDK/wallet omits it, use a documented cryptographic verification path or a safe SDK-supported identity field. Do not weaken message-signature verification by simply making it optional without an independent proof.
- Test rejected/cancelled WalletConnect modal, wallet app unavailable, browser return-to-app, session restoration, account switch during a pending signature, and Testnet-to-other-network switch.
- The transaction path independently parses and checks the signed XDR and reads the Horizon transaction/operation back. Live device tests must still prove the actual wallet's returned XDR matches the expected envelope and signer.

These are open acceptance tests, not claims of observed defects in a live wallet session.


### WP9 — Wallet state integrity and authorization freshness (open; production blocker)

Static review of the current demo source identified two additional control requirements. These are code-review findings about missing visible lifecycle/revalidation handling, not evidence that a live exploit or payment loss has occurred.

1. **Wallet session lifecycle:** the demo stores the connected address and provider in module-level state after connection. The reviewed source does not currently register explicit handlers for WalletConnect disconnect/session expiry, account change or chain/network change. Before merge, add supported SDK event handling or a conservative revalidation strategy. On disconnect, session expiry, account switch, or network mismatch, clear the cached wallet identity, disable linking and payment controls, and require a fresh user-approved connection. Ensure a pending link/sign/payment flow aborts if the wallet identity or session changes. Test rejected/cancelled modal, app return-to-browser, restored session, disconnect during pending signature, and account/network switch.

2. **Authorization freshness (historical finding superseded by WP10):** the earlier browser flow attempted to call payment-authorization and `verify-testnet` routes that do not exist in the current API branch. Those calls were removed. The current demo applies browser-local Testnet checks, asks the wallet for explicit human signature, submits through Horizon, and reads back the transaction and payment operation. There is no backend payment authorization or pre-broadcast authorization freshness check in this prototype. For any future production or real-value path, implement a backend-controlled, single-use execution authorization bound to the exact transaction intent and source address, with expiry, revocation and atomic state transition before broadcast. If current authorization cannot be established, do not broadcast. Keep the current demo Testnet-only and human-wallet-approved.

Acceptance evidence: tests for disconnect/account/network changes during each pending step; tests for expired, revoked, consumed and mismatched authorizations; proof that no transaction is broadcast when the final authorization check fails; and independent security review of the complete sequence.


### WP10 — API capability and demo integration scope alignment (open; code/docs correction committed)

Repository-tree and module review on PR #27 head `34cc4a9019a094202c64d6c782ccbf6f6819ecef` found that the API application currently imports Prisma, Auth and WalletLinks modules only. The API source tree contains no payment-authorization module, spending-policy controller/service, approval workflow, isolated signing coordinator, or `verify-testnet` reconciliation route. The prior demo source attempted to call payment-authorization and reconciliation routes that are not implemented in this branch; the prior README overstated backend policy capabilities.

Correction committed on the PR #27 branch:
- Demo payment flow now uses explicitly local browser-only Testnet demo constraints and no longer calls missing payment-authorization or reconciliation routes.
- Optional API integration is limited to implemented account authentication, organization membership lookup, and SEP-53 wallet identity linking.
- `apps/demo/README.md` and `apps/api/README.md` now distinguish implemented identity features from unimplemented payment controls.

Required before any claim of backend-governed or agent-originated payment execution:
1. Implement and test the payment authorization and spending-policy API, including agent/organization scope, recipient/network/asset allowlists, amount and fee limits, idempotency, expiry, revocation, approval states, and atomic single-use execution authorization.
2. Implement a backend execution coordinator with explicit user authorization/signing boundary; never expose private keys to an AI agent or browser backend.
3. Implement independent Testnet reconciliation and prove transaction intent matches the authorization before marking an authorization executed.
4. Add PostgreSQL integration tests for authorization creation, approval/rejection, expiry, revocation, replay, concurrency, transaction binding, and audit rollback.
5. Update architecture, API docs, demo, and investor/hackathon claims only after the routes exist and tests pass.

This WP10 is a scope correction, not an assertion that payment authorization is already implemented. Keep the current demo Testnet-only, with human wallet signing and local browser-only payment checks.


### Latest demo build evidence — 27 December 2026

- Dedicated demo workflow `52120156551` completed with conclusion `success` on source-code commit `7dc33e34ee0ae66ffc0249e467acf3e8e0f15ddc`. Dependency installation and TypeScript/Vite production build both passed.
- The subsequent comparison from that tested commit to current PR #27 head `c2c595f21f53d85b459236d3a4df5d0decbd2910` shows exactly one changed file: root `README.md` (documentation-only). Therefore the successful build covers the current application source and package manifest, while the root README update does not alter the build inputs.
- PR #27 remains open and Draft. This CI result does not close the lockfile/reproducibility gap, live wallet compatibility tests, remaining API integration tests, or independent security review. It is not merge or production approval.


### Follow-up CI verification — commit 7017e0a (27 December 2026)

- Identity workflow `52120322227`: completed SUCCESS. Node dependency installation, Prisma Client generation, API type-check, and identity security tests all passed.
- Demo workflow `52120322197`: completed SUCCESS. Demo dependency installation and production build passed.
- Both workflows ran against commit `7017e0a60b8888c42c62a0dee5b2521740a63319`.
- GitHub currently reports PR #27 as open, Draft, unmerged, and mergeable (`mergeable_state: clean`). This status is not approval to merge: the release gates below remain mandatory.
- The current `apps/demo` directory listing still has no `package-lock.json` or `npm-shrinkwrap.json`; dependency reproducibility remains open. No live desktop/mobile wallet compatibility test or independent security review has been evidenced. Payment authorization remains browser-local demo logic; the API does not provide server-side payment policy authorization or a signing coordinator.


### Follow-up documentation and release-state check — 27 December 2026

- PR #27 head is now `3101a8346b0d1046dc4dfb6b8e7c528e216e1478`. The demo README was revised to remove misleading descriptions of backend authorization/reconciliation and now clearly says payment checks are browser-local, with explicit human wallet signing. The PR description was also refreshed to distinguish implemented identity APIs from unimplemented payment capabilities.
- GitHub Actions returned no workflow run associated with the README-only commit at the time of this check. Do not describe this exact head as freshly CI-verified. Previously verified demo and identity workflow results remain as recorded above.
- `apps/demo/package.json` pins the Stellar SDK and Varial SDK versions but uses semver ranges for Stellar Wallets Kit, TypeScript and Vite. The current demo workflow uses Node 22 and `npm install`; there is still no committed `package-lock.json`. Reproducible dependency installation remains an open release item.
- The user currently has no access to their laptop, so a genuine lockfile cannot safely be generated with the intended local Node/npm toolchain during this work session. Do not hand-author or fabricate one. When the development environment is available, run `npm install --package-lock-only`, inspect the generated lockfile, switch CI to `npm ci`, and rerun a clean production build.
- PR #27 remains open, Draft and unmerged. This documentation update does not satisfy the live iPhone/desktop wallet tests, independent security review, or the mandatory release gates. Keep production data untouched.


### Latest verified CI and repository state — 27 December 2026

- Current PR #27 head before this documentation update: `80f3b10c760fd064be2d206aff902f6ef317a34c`.
- API identity workflow `52120866228` completed with conclusion `success` on that exact head. All job steps passed, including dependency installation, Prisma client generation, API type-check and identity security tests.
- Demo build workflow `52120866206` completed with conclusion `success` on that exact head. Dependency installation and TypeScript/Vite production build passed.
- PR #27 was re-read after the runs: open, Draft, unmerged; GitHub reports mergeable. Mergeability is not release approval.
- Direct repository file check confirms `apps/demo/package-lock.json` is absent. The package manifest contains semver ranges (`@creit.tech/stellar-wallets-kit` `^2.8.0`, TypeScript `^5.7.0`, Vite `^6.0.0`); the workflow uses Node 22 and `npm install`. The dependency-lockfile/reproducibility gate remains open.
- Current demo source and README correctly state that payment checks are browser-local; the current API provides authentication, organization membership and SEP-53 wallet identity linking only. No backend payment authorization, spending-policy service, approval workflow, signing coordinator or payment reconciliation endpoint is implemented.
- These CI results validate the API identity test job and demo production build only. They do not constitute live iPhone/desktop wallet compatibility evidence, full independent security review, or production approval.

Evidence checklist updates:
- [x] API identity workflow `52120866228` passed on PR #27 head `80f3b10c760fd064be2d206aff902f6ef317a34c`.
- [x] Demo build workflow `52120866206` passed on PR #27 head `80f3b10c760fd064be2d206aff902f6ef317a34c`.
- [ ] Generate and commit a genuine `apps/demo/package-lock.json`, switch workflow from `npm install` to `npm ci`, and pass a clean build.
- [ ] Complete live desktop and mobile wallet tests, including WalletConnect return-to-app and account/network/session-change cases.
- [ ] Complete independent security review and remediation.
- [ ] Complete remaining PostgreSQL negative-input/ownership edge-case tests.
- [ ] Implement and test backend payment authorization/coordinator/reconciliation before claiming backend-governed or autonomous payment execution.

The successful CI runs do not waive any release gate. Keep PR #23 and PR #27 Draft and unmerged; keep production data untouched.


### WP11 — API entry-point security and browser-origin integration review (new static findings; open)

A read-only source review of the API entry point, authentication controller and application module identified two implementation gaps that need resolution before exposing the API to browsers or treating authentication as release-ready. These are static code-review findings; no exploit attempt or live browser test was performed.

1. **No explicit CORS allowlist is configured in the current bootstrap.** `apps/api/src/main.ts` creates the Nest application, sets the `v1` prefix and listens, but does not call `enableCors` or install an equivalent origin policy. The demo's browser-side API calls are cross-origin when the demo and API use different origins. The README's instruction to configure an exact CORS origin is therefore not currently backed by visible bootstrap configuration. Required remediation: add an explicit environment-configured allowlist of exact HTTPS origins (with localhost development origins only in development), reject wildcard origins when credentials are involved, document the setting, and add HTTP tests for allowed origin, denied origin and preflight behavior. Do not use permissive `*` as a production workaround.

2. **Login endpoint has no visible authentication rate limit.** `AuthController.login` calls `AuthService.login`; `AuthService.login` verifies the password and optional MFA but does not apply an IP/account-based failed-attempt throttle or lockout/backoff policy. The wallet-link routes have their own PostgreSQL rate limit, but that does not protect `POST /auth/login`. Required remediation: implement a shared, database-backed or otherwise horizontally consistent login throttle with careful privacy-safe keying, progressive delay/temporary block, generic error responses, recovery behavior and audit evidence. Cover distributed/concurrent attempts, window rollover, successful login reset/decay, MFA/recovery-code attempts, and avoid permanent account-lockout denial-of-service. Add real PostgreSQL integration tests and document operational thresholds. Do not rely solely on an in-memory per-process limiter for a multi-instance deployment.

Additional verification required:
- Test CORS preflight and actual requests from the exact demo origin in a real browser.
- Verify reverse-proxy trust settings before relying on `@Ip()` for client IP rate-limit keys; do not blindly trust spoofable forwarded headers.
- Confirm production configuration fails closed when the origin allowlist or rate-limit persistence is missing.
- Include both findings in the independent security review and record remediation/retest evidence.

These items are now release blockers for browser-based API integration and public authentication exposure. They do not invalidate the already passing identity and demo build CI results, but those CI runs did not establish CORS behavior or login abuse resistance. Keep PRs Draft and do not expose production credentials or production data.
