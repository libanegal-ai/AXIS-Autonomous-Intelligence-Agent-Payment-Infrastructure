# AION X Wallet-Linking Release Completion Plan

**Status:** Engineering work plan — not a release approval  
**Scope:** PR #23 (SEP-53 wallet-linking API) and dependent refreshed PR #26 (WalletConnect v2 mobile demo)  
**Network:** Stellar Testnet only  
**Production data:** Must remain untouched until all release gates are approved.

## Current verified baseline

- PR #23 is open and Draft. Its wallet-link service uses Stellar SDK SEP-53 `verifyMessage`, five-minute challenges, one-time challenge consumption, organization/user binding, transactional audit writes, and PostgreSQL-backed rate limiting.
- PR #24 and PR #25 are superseded and closed. Refreshed Draft PR #26 is based on the latest API branch and carries the WalletConnect v2 mobile demo; its TypeScript/Vite build passed in workflow `52116785126` for source commit `7dcfb58fd32dca8b26006c7b9545f6afe7b0fd44`. The current Render deployment is still on the older mobile branch and is not evidence that PR #26 has been deployed. Render reports the existing demo deployment for commit `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` as `live` at https://aion-x-demo.onrender.com. A live static deployment is not proof of successful wallet sessions; desktop/mobile compatibility remains unverified.
- **Real endpoint-to-PostgreSQL integration is now verified:** GitHub Actions run `52116205381` completed successfully on code commit `9aa6729e5aad003cfd2def53b5dd0ff6163bf4fc` using an isolated PostgreSQL service. Prisma validation, migrations, rate-limit SQL, Prisma Client generation, API build, identity/wallet-link tests and the HTTP integration suite all passed.
- The integration suite covers persisted challenge creation, real SEP-53 proof verification, wrong-key rejection, replay/concurrent verification, expiry, cross-organization access, PostgreSQL rate limiting, audit rollback on challenge creation/verification/revocation, and audit-chain integrity under concurrent events. Additional service-level tests for unsupported network, malformed Stellar address, and oversized proof payloads were added in commit `3c2d91c7d7856b05c1ebb1d58d923d696b80d54c`; CI has not yet been observed for that commit. These do not replace the remaining PostgreSQL-backed negative-input and ownership tests.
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

Verified evidence: workflow `52116205381` passed on 27 December 2026 against isolated PostgreSQL. The implemented HTTP suite exercises real NestJS routes and Prisma persistence, including the core challenge, signature, replay, expiry, tenant-isolation, rate-limit and audit-rollback cases. Remaining: add explicit PostgreSQL-backed tests for malformed address, wrong network, malformed payload, challenge ownership/address/network mismatch, and composite-constraint conflict cases before calling the full WP1 matrix complete. The newly added service-level validation tests in commit `3c2d91c7d7856b05c1ebb1d58d923d696b80d54c` are not a substitute for those endpoint/database tests.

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

1. Keep PR #23 Draft until WP1 and WP2 pass.
2. Review PR #23 migration/schema/code diff; ensure migration files are not duplicated or applied twice.
3. Merge PR #23 only after CI and independent review gates are satisfied.
4. Review refreshed PR #26 on the current API branch, keep its demo build green, then refresh it again after PR #23 merges if needed.
5. Complete WP3 live compatibility tests before promoting the demo beyond Testnet.
6. Merge PR #26 only after desktop/mobile matrix and security review pass.
7. Keep Render demo on Testnet. Do not run production migrations or enable payment execution as part of wallet-link completion.

## Evidence checklist

- [x] PostgreSQL endpoint integration CI run URL and passing job — run `52116205381`, commit `9aa6729e5aad003cfd2def53b5dd0ff6163bf4fc`
- [x] Concurrent challenge-consumption test output — included in passing HTTP integration suite
- [x] Audit rollback and audit-chain concurrency test output — included in passing HTTP integration suite
- [x] Shared PostgreSQL rate-limit integration test output — included in passing HTTP integration suite
- [ ] Remaining WP1 PostgreSQL-backed negative-input and ownership edge-case matrix
- [ ] CI result for service-level validation tests in commit `3c2d91c7d7856b05c1ebb1d58d923d696b80d54c`
- [ ] iPhone Safari / Varial Mobile test record
- [ ] Desktop Varial extension test record
- [ ] Wrong-network and cancelled-session test record
- [ ] Independent security review and remediation record
- [ ] PR #23 merge commit and post-merge CI
- [x] PR #26 refreshed mobile branch build — workflow `52116785126` passed
- [ ] PR #26 live device matrix and merge commit
- [x] Render deployment commit SHA verified: `88e3cdfbeb1ec641b24fd4f95250aa0d9d2ea1f5` is reported live
- [ ] Render deployment reviewed against the final approved PR #23 + refreshed PR #26 code state

## Explicit non-goals

This work does not authorize XLM transfers, agent-controlled spending, custody, mainnet use, USDC support, Soroban deployment, or production database migration. Wallet connection and wallet identity verification are not payment authorization.


### WP12 — MFA disable recovery-code parity with approved policy (27 December 2026)

A source review found that the approved MFA change policy allows a security-sensitive MFA change to be reauthenticated with the current password plus either a fresh TOTP or one unused recovery code, but the API's MFA-disable endpoint accepted only TOTP. This was an implementation gap.

Changes committed to the API PR branch:
- `AuthService.disableMfa` now accepts exactly one second factor: a six-digit TOTP or a 32-character hexadecimal recovery code.
- Current password remains mandatory.
- Recovery codes are normalized to uppercase and hashed before lookup; the database update requires `usedAt: null` and must affect exactly one row.
- Recovery-code consumption, MFA credential deletion and revocation of all active sessions now occur inside the same Prisma transaction. If any step fails, the transaction rolls back, preventing a code from being burned without completing the security change.
- The controller validates that exactly one supported factor is supplied and rejects malformed values.
- Added `apps/api/src/identity/auth.service.spec.ts` tests for successful one-time recovery-code use, replay rejection, and rejection when both/neither factors are supplied.
- Updated the identity workflow push branch filter so commits on `feat/aion-x-wallet-linking-api` trigger the identity checks directly.

Commits:
- Service recovery-code support: `a24d962f79d7ba16a8f6bbe679dd28a8ec8db31e`
- Controller validation: `cb49864f322062ab672630ecec7b895250a77972`
- New tests: `c1289e60cf5600900765cd605b149dbc7f233104`
- Atomic recovery-code consumption correction: `b4e4635f2dc5eaf512c4e4b7adbbca18a54618cd`
- Test transaction mock correction: `c755303c346020d98bc241ff47a5f34dfae944bc`
- CI branch trigger correction: `48f74a97e8223c45096c8a74f8dcea852f19d4c7`

Validation state at documentation update:
- Workflow `52121418577` is queued on head `48f74a97e8223c45096c8a74f8dcea852f19d4c7`; no pass or failure is claimed yet.
- This is code-level remediation plus unit tests, not live authentication testing or independent security approval.
- Keep PR #23 Draft and unmerged until the workflow passes and all other release gates (PostgreSQL endpoint tests, CORS allowlist, login abuse protection, wallet device compatibility and independent security review) are closed.


### WP12 CI result — 27 December 2026

- Identity workflow `52121418577` completed with conclusion `success` on code commit `48f74a97e8223c45096c8a74f8dcea852f19d4c7`.
- Verified steps: dependency installation, Prisma Client generation, API TypeScript type-check, and the complete identity security test command including the new MFA recovery-code tests.
- The current PR #23 head after the follow-up documentation update is `e56d97fc880dd3f010c8451b7837a5f6f8bda1b6`; that commit is documentation-only. The successful workflow validates the immediately preceding code/CI commit, not a fresh execution on the documentation-only head.
- CI success does not close CORS, login rate limiting, remaining PostgreSQL endpoint edge cases, live wallet device compatibility, or independent security review.


### WP13 — CORS allowlist and TOTP validation correction (27 December 2026)

Changes committed:
- Added `apps/api/src/cors-config.ts` with an exact-origin allowlist parser. Production startup fails closed if `CORS_ALLOWED_ORIGINS` is absent; wildcard and non-HTTP(S) entries are rejected. Development defaults only to localhost Vite origins.
- Enabled the policy in the NestJS API bootstrap. Only GET, POST and OPTIONS are exposed; only Content-Type and Authorization headers are allowed; credentialed CORS is disabled. Requests without an Origin header remain available to non-browser clients.
- Added unit tests for local development origins, explicit production allowlists, blocked origins, wildcard rejection and non-browser requests.
- Added `CORS_ALLOWED_ORIGINS` guidance to `apps/api/.env.example` and deployment instructions to `apps/api/README.md`.
- Corrected a double-escaped six-digit TOTP regular expression in both MFA-disable service validation and controller validation. The previous pattern could reject valid six-digit TOTP values.

Commits:
- CORS policy helper: `4276b115fe06b04a9b3c7260a0906f56e182ec55`
- CORS policy tests: `35eafe26e38308d0545093c8a347bd470fd28c7c`
- Test import correction: `b8bd8a359cc60c3d28a9a237e87d60a2a333f24c`
- API bootstrap CORS enforcement: `4c4927c9b80bba1169b34e957665b5548770aed3`
- Environment template: `b8631f5a87fddd198ca20efc5a8fc95eb47fd2f1`
- API scope/deployment README: `636a5b82be497c2be90417d0e507a01736e81bc1`
- TOTP regex service correction: `96db401ab24227186511c6645f0061ea9e8352f6`
- TOTP regex controller correction: `aec1772daf996b877b8154d79dbc7ef6784a00e6`

Validation:
- Identity workflow `52121704879` passed on `b8bd8a359cc60c3d28a9a237e87d60a2a333f24c`, including compilation and identity tests. This includes the CORS helper tests but predates bootstrap integration and the TOTP regex correction.
- Identity workflow `52121734197` is running on `4c4927c9b80bba1169b34e957665b5548770aed3`; no result is claimed yet.
- PostgreSQL migration/integration workflow `52121704931` is running on `b8bd8a359cc60c3d28a9a237e87d60a2a333f24c`; no result is claimed yet.
- Current PR #23 head includes later documentation updates; these do not imply a fresh test on the final head.

Still open:
- Login endpoint abuse throttling/backoff with trusted proxy configuration and PostgreSQL concurrency tests.
- Full negative-input and ownership edge-case matrix for wallet-link HTTP endpoints.
- Live desktop/mobile wallet compatibility, including WalletConnect mobile return-to-app.
- Reproducible demo lockfile and clean `npm ci` build.
- Independent security review.


### WP13 strict-TypeScript correction — 27 December 2026

- Identity workflow `52121734197` on commit `4c4927c9b80bba1169b34e957665b5548770aed3` failed at API type-check because the Nest CORS origin callback parameters were implicitly typed as `any`.
- Corrected the callback signature explicitly in `apps/api/src/main.ts` (commit `67eeaf75832214e0bae9729c2cee4262b1d67258`).
- New identity workflow `52121893493` was queued on that correction commit. Its result is pending; do not claim the CORS bootstrap passes until it completes.
- The failed workflow's dependency installation reported six high-severity npm audit findings. Their dependency paths and exploitability have not yet been reviewed; record as a separate dependency-security investigation item, do not run `npm audit fix --force` or upgrade dependencies blindly.


### WP14 — CORS method coverage and dependency vulnerability triage (27 December 2026)

Further route review found the wallet-links controller exposes `DELETE /v1/wallet-links/:id` for revocation. The initial CORS method list omitted DELETE, which would prevent a browser frontend on a different origin from completing the preflight for wallet revocation. The CORS policy now allows GET, POST, DELETE and OPTIONS. A recursive API controller inventory found no PUT or PATCH routes in the current API controllers.

CORS allowlist hardening:
- Allowlist entries must now be canonical exact origins: URL origin must equal the configured string; paths, trailing slashes and embedded credentials are rejected.
- Added unit tests for those malformed entries.
- The existing exact-origin policy remains fail-closed in production, rejects wildcard entries and disables credentialed CORS.

Dependency audit evidence:
- Workflow `52122035770` completed SUCCESS on commit `6cac0de2d1039ed745f3c7e3d8d5b8bfbff556e9`; identity TypeScript check and all 31 identity/wallet-link unit tests passed.
- Its npm audit reported 6 high, 0 critical vulnerabilities:
  - `@stellar/stellar-sdk` (direct) — high via Axios.
  - `axios` (transitive) — two advisories: GHSA-6746-99mh-37fc and GHSA-26pv-57r2-4g6r.
  - `@prisma/config` (transitive) — high via `deepmerge-ts` and `effect`.
  - `deepmerge-ts` — GHSA-ggr8-5vv4-36mx (stack exhaustion).
  - `effect` — GHSA-7589-6fvf-x4pw (ReDoS).
  - `prisma` (direct) — high through `@prisma/config`.
- npm reported a semver-major SDK downgrade as its suggested Axios fix. Do not accept that automated recommendation without checking Stellar SDK compatibility. No dependency downgrade, forced upgrade or production dependency mutation has been made.
- The identity workflow now records the resolved dependency tree and runs `npm audit fix --dry-run` to expose a non-mutating remediation plan. The dry-run output is pending.
- API package lockfile is absent, so resolved versions may change between installs. Reproducible dependency resolution remains a separate open gate.

Current validation:
- Identity workflow `52122201925` is running on commit `719f1dca3ff294d3a0ad8a6d6b97f7a88e4ff490` (includes dependency-tree and dry-run reporting); no result claimed yet.
- PostgreSQL workflow `52122201954` is running on the same commit; no result claimed yet.
- CORS canonical-origin tests and DELETE method update are included in this latest code line; await current identity workflow before marking them validated.

Open gates remain login abuse throttling, complete PostgreSQL endpoint edge cases, live desktop/mobile wallet compatibility, lockfile plus clean `npm ci`, dependency remediation and independent security review.


### WP14 validation update — 27 December 2026

- Identity workflow `52122187343` completed SUCCESS on code commit `25af62c8f1f74e404c031b9429c39a15390d6806`. The API type-check and all 31 identity/wallet-link unit tests passed, including canonical CORS-origin tests.
- PostgreSQL integration workflow `52122181980` completed SUCCESS on the same code commit. Verified steps: Prisma schema validation; all migrations against isolated PostgreSQL; PostgreSQL wallet-link rate-limit upsert; Prisma Client generation; API build; identity/wallet-link tests; and wallet-link HTTP integration tests against PostgreSQL.
- The successful PostgreSQL workflow used an isolated CI database; production DB was not accessed.
- Workflow `52122201925` failed only in the dependency audit-report step because the script incorrectly assumed `npm audit fix --dry-run --json` emits JSON. It does not; the command's output was plain text. No application code or tests failed in that run.
- The audit reporting command was corrected to capture plain text. Workflow `52122302570` is queued on workflow-only commit `8bf607624dfe51f8f2b07e63bf42214a3b7533e5`; its result is pending.
- CORS route methods now include DELETE for wallet revocation; this code is included in the successful 25af62c CI runs.


### WP15 — PostgreSQL-backed login abuse throttling (27 December 2026)

Implemented on the API PR branch:
- Added a dedicated `auth_login_rate_limits` PostgreSQL table and Prisma model, with a composite key on a hashed bucket identifier and fixed one-minute window.
- Added atomic PostgreSQL upserts for distributed IP and account failure counters; old buckets are cleaned during writes.
- Enforces a limit of 120 login requests per source IP per minute and 10 failed login attempts per normalized email address per minute.
- Account failure counter increments only after invalid credentials or MFA; successful login clears that account's failure bucket for the current window.
- Throttling is temporary (one-minute window); no permanent account lockout is used.
- IP and email values are not stored in the rate-limit table; only SHA-256 bucket hashes are stored.
- Added unit tests for account throttling across different IPs, IP throttling across different accounts, and successful-login reset.
- Added an HTTP integration test that exercises the login route against PostgreSQL, checks the 401-to-429 transition, and verifies the persisted account counter.
- Updated API README to describe the thresholds and browser CORS methods.

Commits:
- Service limiter: `dc0c5e19611a0d0f026d5ef80a0c2b92430d0137`
- Prisma model: `4f1bb257e7a4b8b77721cec98db2a1863f05ecd0`
- SQL migration: `db59b9fd587383f9ca8a95bee419813b0b8a63cd`
- Unit tests: `63b95e6a19a84c27117ffc638c8c061294a7461c`
- Nest HTTP 429 correction: `e3f8415fc91f2b18c0f6636e5cc94f4a933ee968`
- Test assertion correction: `aa4b69f3bf2e45bf18cec2b8f4f6e5586194c234`
- PostgreSQL HTTP integration test: `a64271a69a8eb601e3113b4dbe596acfa7ab6f55`
- API README update: `e2e755684c95c75c66a9354abe231be09977c58d`

CI observations:
- First type-check exposed that NestJS does not export `TooManyRequestsException`; corrected to `HttpException` with `HttpStatus.TOO_MANY_REQUESTS`.
- Identity workflow `52122737000` and PostgreSQL integration workflow `52122737010` are running/pending on code commit `aa4b69f3bf2e45bf18cec2b8f4f6e5586194c234`; results pending.
- API README documentation-only commit is later than those code checks.

Limitations:
- IP identification uses Nest/Express request IP with default proxy trust disabled. Behind a reverse proxy, the API sees the proxy peer unless a trusted-proxy policy is deliberately configured. Do not trust arbitrary X-Forwarded-For headers.
- Fixed one-minute windows can allow a short burst at the window boundary; production tuning and independent security review remain required.
- PostgreSQL migration and real endpoint tests must pass before treating this control as validated.


### WP15 validation result and Axios mitigation experiment — 27 December 2026

Successful validation:
- Identity workflow `52122737000` completed SUCCESS on code commit `aa4b69f3bf2e45bf18cec2b8f4f6e5586194c234`: Prisma Client generation, API type-check and all 35 identity unit tests passed, including the new login throttling tests.
- PostgreSQL integration workflow `52122730956` completed SUCCESS on the same code commit: the new migration applied successfully to isolated PostgreSQL, Prisma schema validation and API build passed, all 35 unit tests passed, and all 11 HTTP integration tests passed.
- The new real-PostgreSQL login test verified ten invalid login attempts return 401, the next attempt returns 429, and the account bucket persists with count 10.
- Follow-up identity workflow `52122779021` and PostgreSQL workflow `52122779077` completed SUCCESS on `879fe7080b24d7984f707122b5027d160b88bfd9`, which contains documentation-only updates after the tested code commit.

Dependency mitigation experiment:
- Installed tree identified: `@stellar/stellar-sdk@17.5.0` -> `axios@1.20.0`; `prisma@6.19.3` -> `@prisma/config@6.19.3` -> `deepmerge-ts@7.1.5` and `effect@3.21.0`; `@prisma/client@6.19.3`.
- Added a temporary candidate npm override `axios: ^1.22.0` in `apps/api/package.json` to retain Stellar SDK 17.5.0 while addressing the Axios advisories. This is a candidate mitigation only; compatibility and the new audit count must be validated by CI before acceptance.
- Current package/override head is `778278f6022e593ab73b5c4792a4f40ec9360c51`. Identity run `52122888217` and PostgreSQL run `52122888144` are queued; results pending.
- Do not accept a dependency remediation until the SDK build/tests pass and audit output confirms the relevant advisory is removed. Prisma transitive findings remain open pending a compatible update strategy.


### WP16 — Axios override validation result (27 December 2026)

- Candidate override `axios: ^1.22.0` resolved `@stellar/stellar-sdk@17.5.0` to `axios@1.23.0`; the SDK was not downgraded.
- Identity workflow `52122888217` completed SUCCESS on package commit `778278f6022e593ab73b5c4792a4f40ec9360c51`: audit reporting, Prisma Client generation, API type-check and all 35 identity unit tests passed.
- PostgreSQL workflow `52122888144` completed SUCCESS on the same package commit: migration, schema validation, API build, all 35 unit tests and all 11 HTTP integration tests passed against isolated PostgreSQL.
- Audit count decreased from 6 high / 0 critical to 4 high / 0 critical. Both Axios advisories were removed without downgrading Stellar SDK 17.5.0.
- Remaining 4 high findings are in Prisma's config toolchain: `deepmerge-ts@7.1.5` (GHSA-ggr8-5vv4-36mx) and `effect@3.21.0` (GHSA-7589-6fvf-x4pw), with parent findings reported against `@prisma/config@6.19.3` and `prisma@6.19.3`.
- The dry-run plan reports these remaining findings can be addressed by non-force `npm audit fix`; however, exact updated versions and compatibility are not yet validated. No forced upgrade or Prisma major-version upgrade has been applied.
- Current PR head after this documentation update is later than the tested package commit; the above successful workflows validate the exact package/code commit `778278f...`.

Open dependency gates:
- Determine and test a compatible semver-safe Prisma toolchain update for the remaining 4 high findings.
- Generate and commit a real API package lockfile using the intended Node/npm toolchain; change CI to `npm ci` and validate a clean install.
- Independent security review remains mandatory.


### WP16 semver-safe Prisma remediation experiment — 27 December 2026

- Ran `npm audit fix` (without `--force`) in a disposable GitHub Actions runner after the Axios override.
- The post-fix audit remained at 4 high / 0 critical. Resolved tree remained `prisma@6.19.3`, `@prisma/config@6.19.3`, `deepmerge-ts@7.1.5`, and `effect@3.21.0`; the non-forced operation did not remediate the Prisma advisories.
- Identity workflow `52123126473` completed SUCCESS on experimental workflow commit `9b34821472b7cb862bbdbdb9cc06016792bbea31`; Prisma Client generation, type-check and 35 identity tests passed after the non-forced audit-fix trial.
- The temporary experiment step has been removed from the normal identity workflow in commit `ae8bc3d320463d78ecd31329211b77f3fd02ab54`; regular CI no longer mutates dependencies using `npm audit fix`.
- Conclusion: no semver-compatible automatic remediation was demonstrated for the remaining Prisma findings. Do not force-upgrade Prisma or override Prisma's internal dependencies without compatibility testing. A deliberate Prisma upgrade plan, lockfile and full migration/integration validation are required.


### WP17 latest-head verification — 27 December 2026

- Current PR head `ea40d2cd278308787c160515ed3f81430d59d6a1`.
- Identity workflow `52123282449`: SUCCESS on the exact current PR head.
- PostgreSQL integration workflow `52123282539`: SUCCESS on the exact current PR head.
- PostgreSQL workflow applied migration `20261227010000_add_auth_login_rate_limits`, validated Prisma schema, generated Prisma Client, built the API, passed all 35 unit tests and all 11 HTTP integration tests. The new login throttling endpoint test passed with real PostgreSQL persistence.
- The temporary `npm audit fix` experiment is absent from the normal workflow; CI does not mutate dependencies. The normal audit report continues to identify 4 high / 0 critical findings after the validated Axios override.
- Current code and CI are verified on the exact current PR head. Remaining release blockers: 4 Prisma toolchain advisories, no committed API/demo lockfiles with `npm ci`, incomplete wallet-link negative-input/ownership matrix, no live desktop/mobile wallet tests, and no independent security review.


### WP18 — Refresh mobile demo branch against current API base (27 December 2026)

PR #27's previous mobile branch was no longer aligned with the API branch: compare showed 36 commits ahead and 45 behind, with the merge base at the older API commit `a19fea7039c33fe4edf8b2a41101ef96b674cbb0`. It was not merged.

Created new branch `feat/aion-x-walletconnect-mobile-refresh-v4` directly from current API head `a96d6f0d987d56c84d03ec7a1b0debbc975dbb3e`, then ported only demo-specific files:
- `apps/demo/README.md`
- `apps/demo/package.json`
- `apps/demo/src/main.ts`
- `apps/demo/.env.example`
- `.github/workflows/aion-demo-build.yml` (branch filter updated to v4)

The refreshed branch compared to current API base: ahead 5, behind 0, no divergence. API README, root README, current release plan, hackathon checklist, latest migrations and security fixes are inherited from the current API base rather than copied from the stale branch.

- New Draft PR #28: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/28
- Demo workflow `52123576028` was queued on commit `0395e932d7418406c9120506df91e22ef015aa37`; result pending.
- PR #27 remains open Draft but its description now marks it superseded; do not merge PR #27.
- Demo package lockfile remains absent. Live desktop/mobile wallet testing and independent security review remain open.


### WP18 demo build result — 27 December 2026

- PR #28 demo workflow `52123576028` completed SUCCESS on `0395e932d7418406c9120506df91e22ef015aa37`.
- Dependency installation and TypeScript/Vite production build passed.
- PR #28 remains Draft, open, unmerged and currently mergeable according to GitHub metadata.
- This is a compile/build result only. No live desktop/mobile wallet session, message signing, transaction signing or WalletConnect return-to-app test is claimed.
- Demo lockfile remains absent; `npm ci` reproducibility remains open.


### WP19 — Prisma transitive dependency advisory remediation experiment (27 December 2026)

Draft PR #29: https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/29

A separate experiment branch `chore/aion-x-prisma-transitive-audit-fix` was created from API PR #23's current head. It adds npm overrides:
- `deepmerge-ts: 8.0.0` — patched release for GHSA-ggr8-5vv4-36mx.
- `effect: 3.22.1` — patched release for GHSA-7589-6fvf-x4pw.
- Retains `axios: ^1.22.0`, resolving to `axios@1.23.0`.

Prisma and @prisma/client remain at `6.19.3`; Stellar SDK remains `17.5.0`. No Prisma major upgrade, forced update or production change was made.

Validation on exact experiment head `2d4ccf111d1dda8c4be6890ccbd332d004a439ca`:
- Identity workflow `52124165769`: SUCCESS. npm install/audit reported 0 vulnerabilities; dependency tree confirmed `deepmerge-ts@8.0.0` and `effect@3.22.1`; Prisma Client generation, API type-check and all identity security tests passed.
- PostgreSQL workflow `52124165757`: SUCCESS. Prisma schema validation, all migrations on isolated PostgreSQL, rate-limit upsert, Prisma Client generation, API build, all identity/unit tests and all wallet-link HTTP integration tests passed.

Compatibility qualification:
- The overrides include a major-version change for transitive `deepmerge-ts`. The successful CI suite demonstrates compatibility for the current tested Prisma CLI/configuration, schema, migration, generation, API build and covered integration flows. It is not a guarantee of upstream Prisma support or proof for untested code paths.
- Keep PR #29 Draft and unmerged pending independent security/code review, lockfile generation, clean `npm ci` validation and review of the dependency override policy.
- The tested dependency installation still uses `npm install` without a committed package lockfile. Reproducible dependency pinning remains open.
