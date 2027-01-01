# AION X — Production Readiness and Go-Live Gate

**Owner:** Axis Ledger Lab Ltd  
**Product:** AION X — Governed AI Agent Payments & Financial Infrastructure  
**Last reviewed:** 1 January 2027  
**Hosting target:** Render  
**Production decision:** **NO-GO — hosted Testnet development/demo only**

This document is the authoritative engineering release gate. A successful build, green CI run, or Render `live` status is not by itself evidence that a financial service is safe for production.

## 1. Non-negotiable trust model

> AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

- Agent credentials may create payment intents only.
- Agents cannot approve, sign, broadcast, reconcile, manage wallet keys, or change financial policy.
- The requester cannot approve their own payment.
- The wallet owner explicitly reviews and signs the exact transaction.
- Stellar Horizon independently verifies settlement.
- Provider adapters remain isolated. No implicit routing between Stellar and Fystack.
- Fail closed on missing configuration, uncertain transaction state, failed authorization, or provider errors.

## 2. Current verified scope

| Area | Current evidence | Production status |
|---|---|---|
| Stellar payment path | Stellar Testnet, native XLM; owner-reported and Horizon-checked test transfers | Testnet only |
| Identity / MFA / RBAC | Implemented; authentication and agent-credential throttling now use PostgreSQL-backed shared windows; automated tests added | Needs independent security verification and full route abuse coverage |
| Financial policy / distinct approval | Implemented; automated tests and PostgreSQL race tests | Needs witnessed end-to-end release run |
| Wallet ownership | SEP-53 challenge flow and wallet-link tests | Device/browser compatibility gate remains |
| Audit integrity | Append-only database guard and audit-chain tests | Needs retention, alerting and recovery operations |
| PostgreSQL migrations | Clean PostgreSQL 18 migration validation in CI | Backup/restore drill not evidenced |
| Fystack | Authenticated Sandbox wallet and balance read adapter; HMAC and organization-role tests | Sandbox/read-only; no live workspace handshake evidenced |
| Render | API and demo reported live; API deploy state recorded separately | Availability/SLO and disaster-recovery evidence absent |
| CI | API type-check, build, tests, PostgreSQL migration/integration tests and high/critical dependency audit workflow added on hardening branch | Must pass on the reviewed merge commit |
| Independent security review | Owner reports reviewers available; signed findings are not attached here | Open |
| Customer/pilot validation | No verified paid pilot evidence attached | Open |

## 3. Hardening baseline added on the production-readiness branch

The API bootstrap is being hardened with:

- Exact-origin CORS allowlisting; production refuses an empty or malformed origin list.
- Production HTTPS-only CORS origins (local loopback is allowed for development).
- Security response headers: `nosniff`, frame denial, restrictive referrer and permissions policies, and `no-store`.
- HSTS on production responses.
- A fresh response correlation ID exposed as `X-Request-Id`.
- Explicit one-proxy-hop trust for Render's TLS-terminating edge.
- Validation of `PORT` before binding.
- Explicit CORS headers for the idempotency key.\n- Separate liveness (`GET /v1/health`) and database readiness (`GET /v1/health/ready`) probes.\n- Authentication and agent-credential rate limits moved from per-process memory to atomic PostgreSQL-backed shared counters; caller identifiers are SHA-256 hashed before storage and throttling fails closed if PostgreSQL is unavailable.

These changes are on `hardening/production-readiness-baseline`; do not describe them as live until the branch has passed CI, been reviewed, merged and deployed.

## 4. Required gates before any real-money / Mainnet launch

### Security
- Independent threat model covering agent credentials, tenant isolation, payment authorization, signing, replay, webhook trust, provider compromise and database access.
- OWASP ASVS Level 2 baseline, with Level 3 controls selected for custody/signing and other critical financial paths.
- Independent penetration test / VAPT; all critical and high findings fixed and retested.
- SAST, dependency/SCA, secret scanning, container/IaC scanning where applicable, and an SBOM attached to each release.
- MFA enforcement for privileged roles; verified session expiry, revocation and recovery behavior.
- Organization-scoped authorization tests for every read and write endpoint.
- Global abuse controls: bounded request size, per-IP and per-identity limits, credential revocation, replay prevention and alerting.
- Key lifecycle: managed secret storage, rotation procedure, least privilege and documented break-glass access.

### Financial correctness
- A witnessed clean-session run from agent ID → intent → policy decision → distinct human approval → exact transaction review → wallet-owner signature → chain confirmation → independent reconciliation.
- Idempotency under concurrent retries and ambiguous provider timeouts.
- Explicit payment state machine and no automatic retry of an uncertain broadcast without reconciliation.
- Daily and per-transaction limits proven under concurrent load.
- Reconciliation mismatch alerts and manual exception workflow.
- No private key, seed phrase or signing secret in API, agent runtime, logs, CI or browser storage.

### Reliability and operations
- Production/staging separation with independent credentials and databases.
- Automated encrypted database backups and a successful restore drill.
- Documented RPO/RTO approved by the owner; test recovery from database loss and provider outage.
- Readiness/liveness health checks, structured logs, metrics, dashboards and actionable alerts.
- Defined availability and latency SLOs, error budgets and on-call ownership.
- Rate-limited provider retries with timeouts, bounded backoff and circuit-breaker behavior.
- Incident response, security incident evidence preservation, communication and rollback runbooks.
- Migration rehearsal against a production-sized copy; no destructive schema changes without reviewed backup and rollback plan.

### Legal, compliance and business
- Confirm operating jurisdictions, licensing perimeter, custody model, sanctions/KYC/AML responsibilities and data-protection obligations with qualified advisers.
- Confirm whether card data is in scope; do not imply PCI compliance unless applicable controls and assessment are complete.
- Signed provider terms and documented vendor-risk review.
- Customer acceptance, support process, service terms and a tested complaint/dispute path.
- No SOC 2, ISO 27001, PCI DSS or regulatory certification claim without the relevant independent assessment.

## 5. Explicitly disabled / not claimed

- Fystack production credentials and production endpoints.
- Fystack withdrawals, signing, broadcasting, webhook processing and deposit confirmation.
- Stellar Mainnet or real-money execution.
- Custodial key management or AI-controlled private keys.
- Cross-chain settlement and automatic network routing.
- Production SLA, disaster-recovery certification, penetration-test pass or regulatory approval.

## 6. Go-live approval record

A production release is permitted only when every critical gate above has a named owner, attached evidence, and explicit sign-off. A failed or unknown critical gate means **NO-GO**.

Required sign-offs:
1. Engineering owner — release commit, tests, migrations and rollback verified.
2. Security reviewer — threat model, VAPT findings and retest accepted.
3. Financial operations owner — limits, approval separation and reconciliation accepted.
4. Infrastructure owner — backups, restore drill, monitoring and incident response accepted.
5. Legal/compliance adviser — jurisdiction and operating model reviewed.
6. Product owner — customer acceptance and support readiness accepted.

## 7. Evidence references

- [OWASP Secure by Design Framework](https://owasp.org/projects/secure-by-design-framework)
- [OWASP Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [NIST SP 800-228 — API Protection for Cloud-Native Systems](https://csrc.nist.gov/pubs/sp/800/228/final)
- [Render deployment record](docs/RENDER-HOSTING-DEPLOYMENT.md)
- [Fystack integration boundary](docs/AION-X-FYSTACK-INTEGRATION.md)
- [Stellar Testnet evidence](AION-X-TESTNET-EVIDENCE.md)
- [Technical hardening record](docs/AION-X-TECHNICAL-HARDENING.md)
