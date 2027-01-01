# AION X — Threat Model (Engineering Baseline)

**Owner:** Axis Ledger Lab Ltd  
**Date:** 1 January 2027  
**Scope:** Hosted Stellar Testnet / native XLM demo and governed agent-payment API  
**Status:** Internal engineering threat-model draft for independent review; not a VAPT report, certification, or production approval.

## 1. Security objective

Preserve the invariant:

> AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

An agent must never gain authority to approve, sign, broadcast, reconcile, manage wallet keys, or alter organization policy. A payment may be recorded as executed only after the exact transaction is independently reconciled against Stellar Testnet Horizon.

## 2. System assets

| Asset | Security property | Primary protection |
|---|---|---|
| Agent bearer credentials | Confidentiality, expiry, revocation, least privilege | 32-byte cryptographic randomness; SHA-256 digest at rest; scope and membership checks |
| User sessions / MFA | Authentication integrity | Session auth, MFA, organization membership and role guards |
| Organization and policy records | Tenant isolation, integrity | Organization-scoped access checks and role enforcement |
| Payment intents / approvals | Authorization integrity, separation of duties | Policy re-evaluation, distinct approver, requester cannot self-approve |
| Wallet-link challenges | Ownership proof, replay resistance | SEP-53 challenge/signature flow and challenge consumption tests |
| Signed transaction / reserved hash | Exact-transaction binding | Hash reservation and idempotent execution boundary |
| Stellar settlement evidence | Independent correctness | Horizon reconciliation of source, destination, amount, native asset and success |
| Audit events | Integrity and traceability | Append-only sequence/hash chain in a database transaction |
| Database and encryption keys | Confidentiality, availability, recoverability | PostgreSQL access controls; secret management and backup gates remain to be evidenced |
| Build artifacts and dependencies | Supply-chain integrity | SHA-pinned GitHub Actions, CodeQL, Dependabot, dependency audit, CycloneDX SBOM |

## 3. Trust boundaries and data flow

1. **Browser / wallet ↔ AION X API:** untrusted client input; HTTPS and exact-origin CORS; session and organization authorization required.
2. **Agent runtime ↔ API:** bearer credential is a constrained capability. Only payment-intent creation is allowed; no approval or signing authority.
3. **API ↔ PostgreSQL:** trusted service-to-database boundary; tenant scoping, transactional policy/audit writes and shared rate-limit counters are required.
4. **Human approver ↔ policy service:** a distinct authorized human must approve; policy is re-evaluated at approval time.
5. **Wallet owner ↔ wallet provider:** transaction details must be reviewed and signed by the wallet owner; AION X must not receive seed phrases or private keys.
6. **API ↔ Stellar Horizon Testnet:** external evidence boundary; reconciliation must verify the exact reserved transaction and operation details.
7. **API ↔ Fystack:** isolated Sandbox/read-only adapter only; no implicit routing, signing, withdrawal or production settlement.
8. **GitHub ↔ Render:** deployment supply-chain boundary; the reviewed hardening PR is not yet merged/deployed. Current Render service configuration and deployment records are separate evidence.

## 4. Threat scenarios and required controls

| ID | Threat | Required control | Evidence / status |
|---|---|---|---|
| T-01 | Stolen agent credential used to spend funds | Narrow scope, one-time secret display, digest-only storage, expiry/revocation, issuer membership checks, rate limiting | Controls observed in source and CI; credential rotation/incident drill remains open |
| T-02 | Agent self-approves or escalates privilege | Separate human approver; requester cannot approve; agent route cannot approve/sign/broadcast | Source review and automated tests; witnessed full workflow remains open |
| T-03 | Cross-tenant data access | Organization binding on every protected route and role enforcement | Guards inspected and integration tests pass; full endpoint-by-endpoint independent authorization review remains open |
| T-04 | Policy changed between request and approval | Re-evaluate freeze, agent state, wallet link and current policy at approval | Service logic inspected and policy tests pass |
| T-05 | Replay / duplicate payment under retries | Idempotency key binding, atomic reservation of exact transaction hash, concurrent compare-and-set, uncertain-state fail-closed behavior | Prior PostgreSQL concurrency test evidence exists; witnessed hosted retry/reconciliation remains open |
| T-06 | Wrong transaction falsely marked settled | Reconcile exact hash against Horizon; compare source, destination, amount, native asset and success | Testnet reconciliation service inspected; production network is explicitly disabled |
| T-07 | Wallet-link challenge replay or spoofing | Domain-bound signed challenge, one-time challenge consumption, signature verification | Wallet-link tests exist; live browser/device compatibility evidence remains separate |
| T-08 | Audit log alteration or partial write | Append-only DB enforcement and atomic event/hash-head transaction | Service and DB tests inspected; privileged DB operator threat and restore verification remain open |
| T-09 | API abuse / brute force | Shared PostgreSQL-backed rate limits, request bounds, hashed caller identifiers, fail-closed limiter | Hardening branch implementation and CI tests pass; production traffic tuning/alerting remains open |
| T-10 | CORS / browser-origin abuse | Exact HTTPS allowlist; production fails closed when unset | Config and tests inspected; actual Render CORS value must be reviewed before release |
| T-11 | Supply-chain compromise | Immutable action SHAs, dependency audit, CodeQL, Dependabot, SBOM | API CI and CodeQL pass on commit `aa37c2a86fc4d95d00c5358ff692f437ea657809`; artifact ID `18377316772`; secret scanning setting not verified |
| T-12 | Database loss / ransomware | Encrypted backups, isolated credentials, restore drill, documented RPO/RTO | Not evidenced; release blocker |
| T-13 | Provider outage / ambiguous broadcast | Timeouts, bounded retries, circuit breaker, no blind retry of uncertain payment, reconciliation queue | Fail-closed payment state behavior documented; operational alert and recovery drill not evidenced |
| T-14 | Signing key or seed compromise | Wallet-owner signing; no server custody; secrets excluded from agent/API/browser/logs | Non-custodial design boundary; independent secret scanning and penetration test still required |
| T-15 | Fystack adapter accidentally executes live payments | Sandbox/read-only scope, isolated adapter, explicit environment boundary | Adapter scope documented and tests pass; production credentials/features remain disabled |

## 5. Security controls verified in this engineering pass

- Agent credential generation, digest storage, activation/expiry/revocation and scoped runtime path inspected.
- Organization membership and role enforcement inspected.
- Distinct-approver and approval-time policy re-evaluation inspected.
- Audit hash-chain transaction behavior inspected.
- Stellar Testnet reconciliation checks inspected.
- Production CORS fail-closed configuration and API security headers inspected.
- CI run `53078960286` passed: clean PostgreSQL migrations, type-check, build, bootstrap/CORS, health/readiness, identity, agent credentials/wallet links, financial policy, Stellar boundaries, Fystack Sandbox, PostgreSQL integration/concurrency, high/critical dependency audit, CycloneDX SBOM generation and upload.
- CodeQL run `53078960281` passed for JavaScript/TypeScript.
- SBOM artifact `aion-x-api-sbom`, ID `18377316772`, SHA-256 `2447c2dc8d48a0b45e0511cc7036a3b2ef6c3e4e7acccef7b86ec453f8751d8e`.

## 6. Open security work before production

1. Independent reviewers must validate this model against the complete current diff and submit their own findings.
2. Independent penetration test / VAPT, remediation and retest.
3. Confirm GitHub secret scanning and push protection; add repository-wide secret scan evidence.
4. Confirm actual Render production CORS origins and all required environment variables, including MFA encryption-key handling, without exposing secret values.
5. Demonstrate full witnessed flow: agent ID → intent → policy → distinct human approval → exact transaction review → wallet signature → Horizon confirmation → reconciliation.
6. Demonstrate backup restore, RPO/RTO, monitoring, alerting, incident response and rollback.
7. Review legal/compliance perimeter and obtain customer/pilot acceptance.

## 7. Explicit exclusions

This threat model does not authorize or claim Stellar Mainnet, real-money payments, custody, AI-controlled keys, Fystack production, withdrawals, cross-chain settlement, regulatory compliance, SOC 2, ISO 27001, PCI DSS, or penetration-test certification.

**Decision: NO-GO for Mainnet, custody and real-money production. Testnet demo / pre-production hardening only.**
