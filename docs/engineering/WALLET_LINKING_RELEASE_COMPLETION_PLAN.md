# AION X Wallet-Linking Release Completion Plan

**Status:** Engineering work plan — not a release approval  
**Scope:** PR #23 (SEP-53 wallet-linking API) and dependent PR #24 (WalletConnect v2 mobile demo)  
**Network:** Stellar Testnet only  
**Production data:** Must remain untouched until all release gates are approved.

## Current verified baseline

- PR #23 is open and Draft. Its wallet-link service uses Stellar SDK SEP-53 `verifyMessage`, five-minute challenges, one-time challenge consumption, organization/user binding, transactional audit writes, and PostgreSQL-backed rate limiting.
- PR #24 is open and depends on PR #23. Its demo build previously passed, but live WalletConnect desktop/mobile compatibility has not been independently verified.
- The migration workflow has passed against an isolated PostgreSQL 16 service. That workflow validates migrations and SQL behavior; its current API unit/route tests mock the service/Prisma layer and are **not** endpoint-to-PostgreSQL integration coverage.
- No production database migration is authorized by this plan.

## Work packages and acceptance criteria

### WP1 — Real PostgreSQL endpoint integration tests (release blocker)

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

Acceptance: test suite runs in CI using an ephemeral PostgreSQL 16 service, exits non-zero on any failed assertion, and reports the exact integration test count. The test must prove endpoint-to-database behavior, not only migration success.

### WP2 — Transaction and concurrency hardening (release blocker)

- Exercise Prisma serializable-transaction contention and bounded retry behavior. If retry is not implemented, document the observed safe failure response and prove no partial challenge/wallet/audit state remains.
- Verify that simultaneous challenge verification consumes the challenge once only.
- Verify audit-chain sequence allocation under concurrent wallet events; no duplicate sequence or orphaned audit event.
- Verify rate-limit window rollover, cleanup behavior, and concurrent upsert correctness.
- Confirm database indexes and constraints match the Prisma schema and migrations.

### WP3 — WalletConnect compatibility matrix (release blocker)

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

### WP5 — Independent security review (release blocker)

Review authentication and organization scoping, session handling, CSRF/CORS, rate limiting, challenge replay, signature verification, audit atomicity, SQL injection resistance, dependency vulnerabilities, XSS, WalletConnect deep links, logging/PII, secrets handling, and transaction authorization boundaries.

All findings must be triaged; critical/high findings must be fixed and retested before release. Record reviewer, scope, date, findings, remediation commits and retest evidence. A dependency audit warning is not itself proof of exploitability, but must be triaged and documented.

### WP6 — PR and deployment sequence

1. Keep PR #23 Draft until WP1 and WP2 pass.
2. Review PR #23 migration/schema/code diff; ensure migration files are not duplicated or applied twice.
3. Merge PR #23 only after CI and independent review gates are satisfied.
4. Rebase/refresh PR #24 on the merged PR #23/main state; resolve conflicts and rerun demo build.
5. Complete WP3 live compatibility tests before promoting the demo beyond Testnet.
6. Merge PR #24 only after desktop/mobile matrix and security review pass.
7. Keep Render demo on Testnet. Do not run production migrations or enable payment execution as part of wallet-link completion.

## Evidence checklist

- [ ] PostgreSQL endpoint integration CI run URL and passing job
- [ ] Concurrent challenge-consumption test output
- [ ] Audit rollback and audit-chain concurrency test output
- [ ] Shared rate-limit integration test output
- [ ] iPhone Safari / Varial Mobile test record
- [ ] Desktop Varial extension test record
- [ ] Wrong-network and cancelled-session test record
- [ ] Independent security review and remediation record
- [ ] PR #23 merge commit and post-merge CI
- [ ] PR #24 refreshed base, passing build and merge commit
- [ ] Render deployment commit SHA verified against approved PR #24 head

## Explicit non-goals

This work does not authorize XLM transfers, agent-controlled spending, custody, mainnet use, USDC support, Soroban deployment, or production database migration. Wallet connection and wallet identity verification are not payment authorization.
