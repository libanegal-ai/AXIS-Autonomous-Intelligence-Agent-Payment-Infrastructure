# AION X — AIX Token Security Threat Model

**Version:** 1.0 | **Status:** Proposed security baseline.

## 1. Scope
Threat-model the proposed AIX asset, issuer accounts, distribution, treasury, wallet integrations, API interactions and operational governance. This document is not an audit or certification.

## 2. Assets to protect
Issuer keys; treasury keys; distribution keys; account signer configuration; token supply integrity; customer wallets; API credentials; approval records; treasury records; private customer data; release artifacts.

## 3. Trust boundaries
- Agent runtime is untrusted for signing and approval.
- API credential can create permitted intents only.
- Policy engine evaluates limits and authorization.
- Human approver must be distinct from requester where required.
- Wallet owner controls transaction signing.
- Stellar network is execution and ledger evidence layer.
- Horizon is an independent data source, not a substitute for internal controls.
- Issuer and treasury administration are separate privileged domains.

## 4. Threat scenarios and controls
| Threat | Primary controls |
|---|---|
| Issuer key compromise | Hardware-backed custody, multisig, restricted access, rotation plan |
| Treasury theft | Segregated accounts, threshold signatures, budgets, independent reconciliation |
| Unauthorized mint/issue | Issuer permissions, admin segregation, issuance runbook, evidence review |
| Malicious agent request | Least privilege, schema validation, policy checks, rate limits |
| Self-approval | Distinct requester/approver identity enforcement |
| Supply misreporting | Independent ledger queries, reproducible supply calculation |
| Phishing / address substitution | Trusted address verification, transaction preview, user confirmation |
| Compromised dependency | SBOM, scanning, pinned dependencies, patch process |
| Insider collusion | Multi-person approval, conflict disclosure, audit trail |
| Governance capture | Quorum and concentration analysis, legal review, advisory-first model |
| Liquidity manipulation | No price promises, transparent liquidity policy, market surveillance where applicable |
| Data leakage | Data minimization, encryption, access control and retention policy |

## 5. Required security controls
- No secrets in Git, client bundles, logs or issue trackers.
- Multisignature and signer threshold review.
- Least privilege and separation of duties.
- Secure build and release pipeline.
- Dependency and vulnerability management.
- Immutable or tamper-evident audit events.
- Monitoring, alerting and incident escalation.
- Backup and recovery exercises.
- Independent penetration/security assessment.
- Public disclosure and remediation process.

## 6. Abuse cases to test
Unauthorized issuance, unauthorized transfer, signer downgrade, replayed administrative request, duplicate distribution, altered destination address, false Horizon response, API credential escalation, approval identity collision, treasury proposal manipulation and compromised build artifact.

## 7. Incident response
Classify severity, contain affected credentials/accounts, preserve logs and ledger references, notify authorized governance and counsel, assess user impact, execute only pre-approved recovery steps, publish an incident report when safe and lawful, and track corrective actions.

## 8. Assurance status
All controls in this document are requirements or recommendations until evidence demonstrates implementation. No external audit, penetration test, bug bounty or security certification is claimed.

## 9. Version-specific independent audit requirements

AION X follows the version-specific audit policy in [AION-X-STELLAR-SECURITY-AUDIT-POLICY.md](AION-X-STELLAR-SECURITY-AUDIT-POLICY.md). Each review must identify the exact repository, component, commit, artifact/dependency versions, network and exclusions. A Stellar network-software audit does not audit AION X. A project audit for one commit does not cover later code unless the auditor explicitly confirms it.

Before Mainnet, require independent review of the applicable AIX issuer/asset configuration, AION X API and policy engine, approval/wallet boundary, reconciliation, key management and any Soroban contract actually implemented. No Critical or High findings may remain open. Medium findings require remediation or a documented, time-limited risk exception approved by independent oversight and counsel. Fixes require retest evidence.

Current status: no AION X-specific external audit report is evidenced by this document. Do not describe AION X or AIX as audited.
