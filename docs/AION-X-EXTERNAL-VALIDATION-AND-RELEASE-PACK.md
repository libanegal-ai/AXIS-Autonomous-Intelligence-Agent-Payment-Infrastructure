# AION X — External Validation & Release Pack

**Document status:** Prepared for execution; not evidence that external tests or an independent audit have occurred.  
**Target:** AION X non-custodial Stellar Testnet release candidate.  
**Owner:** Axis Ledger Lab Ltd.  
**Related implementation:** PR #36 — Payment Governance Core.

## 1. Release decision and scope

This pack defines the remaining activities needed before considering a controlled Testnet pilot. It does not authorize production deployment, Stellar Public Network payments, custody, autonomous signing, or autonomous broadcasting.

Release remains **NO-GO** until all mandatory gates in section 6 are evidenced and reviewed.

### Implemented software scope

- Organization-scoped payment policy, intent, approval and execution persistence.
- Exact decimal payment amount handling and daily/per-transaction policy caps.
- Idempotent payment intent creation and expiry.
- Distinct human approvals; requester self-approval is prohibited.
- Recording of a submitted transaction only when its source address belongs to a verified Testnet wallet linked to the submitting user.
- Independent Stellar Testnet Horizon transaction/operation reconciliation before marking an intent confirmed.
- Append-only organization audit trail.
- Automated API, Prisma and PostgreSQL integration CI.

### Explicitly out of scope

- AI access to wallet private keys or seed phrases.
- Server-side signing, custody, autonomous transaction signing or autonomous broadcasting.
- Stellar Public Network/Mainnet payments.
- Issued assets or non-XLM assets.
- Production deployment, production migrations or real-money payments.
- A claim of independent security assurance or certification.

## 2. Real-device WalletConnect test plan

### Test environment

Use a dedicated disposable Stellar Testnet account and a non-production AION X test organization. Do not use a production wallet, seed phrase, real funds, or production API/database.

Record before testing:
- Test date/time in UTC.
- Tester and witness.
- AION X commit SHA and frontend/API build identifiers.
- iPhone model, iOS version, browser and WalletConnect-compatible wallet name/version.
- Desktop OS, browser and wallet extension name/version.
- Network, API base URL and app URL.
- Test account public address only. Never record a seed phrase, secret key, recovery phrase, QR session secret, access token or raw authorization header.

### Device matrix

| ID | Device | Browser / wallet | Required scenarios |
|---|---|---|---|
| D-01 | iPhone | Safari + supported mobile wallet | Pair, approve connection, return to app, refresh, disconnect |
| D-02 | iPhone | Chrome iOS + supported mobile wallet | Pair, approve, return to app, background/resume |
| D-03 | Desktop | Chromium browser + supported extension | Pair, approve, sign request preview, reject |
| D-04 | Desktop | Firefox + supported extension, if supported | Pair, approve, reject, reconnect |
| D-05 | iPhone | Supported wallet after force-close/reopen | Session restoration and safe recovery |
| D-06 | Desktop | Same wallet after browser restart | Session restoration and expiry handling |

Unsupported wallet/browser combinations must be marked **NOT SUPPORTED**, not PASS.

### Test cases and acceptance criteria

| Test ID | Action | PASS criteria |
|---|---|---|
| WC-01 | Connect wallet | Correct Testnet public address is displayed; no secret material is requested or transmitted |
| WC-02 | Reject connection | App remains disconnected and displays a safe, clear outcome |
| WC-03 | Disconnect | Session is invalidated; protected actions require reconnection |
| WC-04 | Mobile deep-link return | User returns to the originating AION X page/app without losing the intended state |
| WC-05 | Background/resume | App resumes safely; stale or expired sessions are handled without authorizing payment |
| WC-06 | SEP-53 identity proof | Challenge is bound to the expected domain, user, wallet, network and expiry; signature verifies |
| WC-07 | Replay challenge | Reusing a consumed/expired challenge is rejected |
| WC-08 | Transaction preview | Wallet displays the intended Testnet network, destination, asset, amount and memo |
| WC-09 | Reject transaction | Rejection leaves payment unsubmitted and does not mark it confirmed |
| WC-10 | Approve and sign | Wallet signs only after explicit human action; API never receives private key material |
| WC-11 | Submit transaction | The recorded transaction hash corresponds to the wallet-approved transaction |
| WC-12 | Reconcile | API independently checks Horizon transaction and operation fields before confirmation |
| WC-13 | Tamper/mismatch | Wrong source, destination, amount, asset, memo, network or failed transaction is not confirmed |
| WC-14 | Duplicate callback | Repeated callback/refresh does not create duplicate execution or ledger effect |
| WC-15 | Account switch | A changed wallet account cannot silently reuse the prior identity or approval |
| WC-16 | Session expiry | Expired/revoked session cannot submit or approve a payment |

### Evidence template

For each test, record:

- Test ID:
- Result: PASS / FAIL / BLOCKED / NOT SUPPORTED
- Date/time UTC:
- Tester / witness:
- Device / OS / browser / wallet versions:
- App commit and environment:
- Sanitized steps:
- Expected result:
- Actual result:
- Transaction hash (Testnet only, if applicable):
- Screenshot/video reference (redacted):
- Defect ID and severity:
- Retest result and date:

Screenshots must not expose QR pairing payloads, tokens, email addresses, personal data or wallet secrets. A test passes only when the acceptance criteria are met and evidence is retained.

## 3. Independent security review — reviewer brief

The reviewer must be independent of the implementation and must not rely only on this document or automated CI. Provide source commit, architecture, test environment and access through a controlled least-privilege process. No production credentials or real wallet secrets should be shared.

### Required review domains

1. **Threat model:** trust boundaries, actors, assets, abuse cases, STRIDE-style threats and payment misuse scenarios.
2. **Authentication and sessions:** login, MFA, session expiry/revocation, recovery codes, CSRF where applicable and sensitive account changes.
3. **Authorization / tenant isolation:** organization scoping, role checks, object-level authorization, IDOR and cross-tenant access.
4. **Payment policy:** deny-by-default behavior, disabled policy, per-transaction and daily limits, policy changes after approval, expiry and concurrent requests.
5. **Approval integrity:** requester self-approval, distinct approvers, role eligibility, approval threshold, duplicate/replayed decisions and race conditions.
6. **Idempotency and replay:** same key/same payload, same key/different payload, concurrent requests, duplicate callbacks and repeated Horizon reconciliation.
7. **Wallet and cryptography:** domain-bound identity proof, challenge entropy/expiry/consumption, signature verification, network binding, wallet switching and key-material exclusion.
8. **Transaction integrity:** exact asset/network/source/destination/amount/memo matching; failed, pending, malformed, duplicate and unexpected operations.
9. **Horizon dependency:** TLS, timeout, response validation, unavailable/stale endpoint behavior, rate limiting, retry behavior and trust in independent chain data.
10. **Data and audit:** append-only audit integrity, sensitive data minimization, logs, retention, backups and access to audit records.
11. **Application security:** injection, SSRF, input validation, unsafe deserialization, dependency vulnerabilities, secrets management and security headers.
12. **Operational security:** deployment permissions, environment separation, CI permissions, dependency pinning, incident response and rollback.

### Required reviewer deliverables

- Signed review report naming reviewer, date, exact commit SHA and scope.
- Architecture and threat-model summary.
- Findings register with unique ID, severity (Critical/High/Medium/Low/Informational), affected component, reproduction steps, impact and remediation.
- Explicit statement of exclusions and limitations.
- Retest evidence for every Critical/High finding and all other findings designated release-blocking.
- Final recommendation: PASS / CONDITIONAL PASS / FAIL, with rationale.

### Finding acceptance

- Any unresolved Critical or High finding: **NO-GO**.
- Medium findings require a documented owner, remediation date and explicit risk acceptance before any controlled pilot.
- A clean automated test suite is not a substitute for this independent review.
- Do not describe the product as audited, certified or independently assured until a completed report supports that exact claim.

## 4. Isolated staging environment plan

Staging must be separate from production at the application, database, credentials, signing and data levels.

### Minimum separation

- Dedicated staging API deployment.
- Dedicated staging PostgreSQL database and database user.
- Separate JWT/session secrets and OAuth/client configuration.
- Dedicated Stellar Testnet wallet addresses and disposable test balances.
- Staging-only Horizon configuration.
- Separate object storage, logs and telemetry namespace if those services are used.
- No production customer data, production credentials, production wallet material or production database connection strings.
- Network egress restricted to required dependencies where practical.

### Environment variables

Use the exact variable names defined by the application and validate them at startup. Do not copy production values into staging.

| Variable / setting | Staging requirement |
|---|---|
| DATABASE_URL | Dedicated staging PostgreSQL only |
| NODE_ENV | staging |
| WALLET_LINK_DOMAIN | Exact canonical staging hostname |
| CORS origins | Explicit staging frontend origin only |
| JWT/session secrets | Unique staging-only random secrets |
| Stellar network | Testnet only |
| Horizon URL | Official Stellar Testnet Horizon |
| Frontend API base URL | Dedicated staging API URL |
| Logging | Redact tokens, signatures, secrets and personal data |

Do not commit secret values to Git. Use the hosting provider's encrypted environment-variable facility or a local secret manager. If no free isolated hosting/database is available, use a local Docker Compose environment on a developer machine; do not repoint staging to production or silently incur paid costs.

### Staging acceptance checklist

- [ ] API and database are dedicated and isolated.
- [ ] Startup rejects missing or invalid production-sensitive configuration.
- [ ] CORS allows only the staging frontend origin.
- [ ] Wallet-link domain matches the staging canonical hostname.
- [ ] Testnet is explicitly configured and verified.
- [ ] No production secrets or data are present.
- [ ] Migration deploy runs against staging database only.
- [ ] Health, readiness, logs and alerting are checked.
- [ ] Backup/restore and rollback procedure is rehearsed.
- [ ] Test data and Testnet wallets can be safely reset.
- [ ] Staging smoke tests and device tests pass.

## 5. Incident and rollback runbook

If a payment mismatch, unauthorized approval, cross-tenant access, key exposure or unexpected transaction is observed:

1. Stop new payment requests and disable the affected organization policy.
2. Preserve sanitized application, audit and provider logs; do not overwrite evidence.
3. Revoke affected sessions and credentials; rotate exposed staging secrets.
4. Identify affected organizations, intents, approvals, execution hashes and environment.
5. Verify transaction state independently through Stellar Testnet Horizon.
6. Do not retry or create a replacement payment until idempotency and chain state are understood.
7. Notify the designated security owner and independent reviewer.
8. Patch, test and retest; document root cause and corrective actions.
9. Re-enable only after an explicit release decision.

Rollback must never delete append-only audit evidence or attempt to reverse an on-chain transaction by editing local records.

## 6. Mandatory release gates

| Gate | Required evidence | Status |
|---|---|---|
| Code and database CI | Successful GitHub Actions run on exact candidate SHA | PASS — run #16 on 376c654cca33f6c57d89b72d8a546bca05c4bca4 |
| Real-device wallet matrix | Completed D-01 to D-06 results and retained sanitized evidence | OPEN |
| Independent security review | Signed report, findings register and retest results | OPEN |
| Isolated staging | Staging API/database configuration and smoke-test evidence | OPEN |
| Release approval | Named approver, exact SHA, scope, rollback plan and explicit GO decision | OPEN |

**Current release decision: NO-GO for production.** The successful CI run verifies the workflow's executed checks only. It does not verify real-device behavior, hosting isolation, independent security assurance or production readiness.

## 7. Evidence index

Attach evidence to the release record using stable references:

- E-001: GitHub Actions run #16 and exact commit SHA.
- E-002: Device test matrix and sanitized screenshots/videos.
- E-003: Testnet transaction hashes and reconciliation output.
- E-004: Independent security report and findings register.
- E-005: Staging architecture, configuration checklist and smoke-test results.
- E-006: Release decision and rollback plan.

Never include private keys, seed phrases, recovery codes, access tokens or unredacted secrets in this evidence pack.
