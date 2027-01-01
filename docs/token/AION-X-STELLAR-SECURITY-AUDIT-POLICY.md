# AION X — Stellar Security Audit & Version Assurance Policy

**Version:** 1.0  
**Date:** 2027-01-01  
**Owner:** Axis Ledger Lab Ltd.  
**Status:** Required project policy; external audit not yet evidenced.

## 1. Purpose and governing rule

AION X adopts the version-specific audit discipline described by Stellar Developer Documentation. An audit applies only to the product, component, scope, commit/release and version explicitly identified in the auditor's report. It does not automatically cover later versions, integrations, infrastructure, frontend code, APIs, operational controls or the AIX asset.

A Stellar Core, Soroban Host, SDK, RPC or Horizon audit is evidence about that Stellar software version only. It is not an audit of AION X.

**Current public status:** This document records the audit programme and release requirements. It does not claim that AION X, AIX, its API, wallet integration, issuer configuration or any project smart contract has passed an independent third-party audit.

## 2. AION X audit scope

The audit programme must split the system into independently identifiable scopes:

| Scope | What the reviewer must examine | Evidence required |
|---|---|---|
| AIX asset / issuer configuration | Issuer permissions, supply controls, trustlines, distribution, authorization and clawback decisions | Network, issuer, asset code, configuration snapshot, transaction IDs |
| Soroban contract (only if implemented) | Authorization, storage, arithmetic, access control, upgradeability, reentrancy-like state interactions, resource exhaustion | Source commit, contract WASM hash, SDK/toolchain versions, deployed contract ID |
| Payment API and policy engine | Authentication, credential scope, policy enforcement, limits, idempotency, replay, race conditions | Commit SHA, API build, schema and test report |
| Approval and wallet boundary | Requester/approver separation, wallet-owner signing, transaction construction and tamper resistance | Commit SHA, supported wallet versions, end-to-end test trace |
| Reconciliation and Horizon verification | Network identity, transaction lookup, status correctness, pagination, duplicate handling and failure modes | Horizon endpoint/network, test vectors, ledger and transaction references |
| Treasury and key management | Multisig thresholds, signer governance, custody, recovery and administrative access | Configuration evidence with secrets redacted |
| Web demo and deployment | Browser trust boundary, origin validation, CSP, secrets exposure, deployment parity | Build artifact digest, deployed commit, environment configuration review |
| Operations | Logging, alerting, backup/restore, incident response and dependency risk | Runbooks, exercise records and configuration evidence |

Do not combine these into a single vague “AION X audited” claim. Publish separate scope statements and reports.

## 3. Version and deployment parity

Every audit engagement must freeze:
- Repository and component name.
- Exact Git commit SHA and branch/tag.
- Release/build identifier and artifact digest.
- Contract WASM hash and deployed contract ID, if applicable.
- Dependency lockfiles and compiler/SDK/CLI versions.
- Stellar network and protocol version.
- Audit start/end dates and report publication URL.
- Explicit exclusions and assumptions.

The production deployment must match the audited artifact. Any material code, dependency, compiler, contract, issuer-permission or configuration change after review requires documented impact analysis and a scoped follow-up review or re-audit before Mainnet release.

A report for one version must never be represented as covering later versions unless the auditor explicitly confirms that scope.

## 4. Auditor independence and report quality

Select an independent firm or reviewer with demonstrated expertise in the relevant primitive. The engagement statement must identify scope, methodology, limitations, code freeze, deliverables and retest expectations.

Publish the complete report where legally and contractually possible. At minimum publish:
- Auditor identity and independence statement.
- Scope, version/commit and review dates.
- Severity definitions and all findings.
- Remediation status and retest evidence.
- Accepted risks with accountable approver and rationale.
- Explicit exclusions and residual risks.

An internal review, automated scanner, unit test, hackathon review or Stellar network audit is not a substitute for an independent AION X audit.

## 5. Finding severity and release gates

Use the auditor's severity taxonomy and map it to the project release policy:
- **Critical:** release blocker; remediate and obtain retest.
- **High:** release blocker for affected scope; remediate and obtain retest.
- **Medium:** remediate before Mainnet unless a documented, time-limited exception is approved by independent risk oversight and counsel.
- **Low / Informational:** track with owner, rationale and target date.

No unresolved Critical or High finding may be accepted for Mainnet launch. A fix is not closed merely because a code change exists; require retest evidence tied to the corrected commit.

## 6. Stellar software version verification

Before each release, consult the official [Stellar Software Versions](https://developers.stellar.org/docs/networks/software-versions) page for compatible versions and the official [Stellar Audits index](https://developers.stellar.org/docs/networks/audits) for published audit coverage.

For every relevant dependency, record:
1. Product/component and exact version.
2. Whether that exact version is listed as audited.
3. Auditor and report URL.
4. Whether the report covers the features AION X uses.
5. Known exclusions and later changes.
6. Whether the deployed version differs from the audited version.

If the exact version is not listed, record **“No published audit evidence located for this exact version”** rather than implying it is audited. Prefer a supported compatible release; do not pin to an obsolete audited release solely to claim audit coverage.

### Published upstream audit evidence (Stellar Core / Soroban host)

The official Stellar audit index lists the following version-specific upstream assessments:

| Component/version | Auditor | Report | What this establishes |
|---|---|---|---|
| Stellar Core and Soroban Host Environment `v25.0.0` | Runtime Verification | [Stellar Core & Soroban Environment Audit (2026-02-06)](https://developers.stellar.org/assets/audits/2026-02-06-runtime-verification-stellar-core-v25.0.0-soroban-environment.pdf) | Published audit evidence for the specifically identified upstream v25.0.0 components and the report's stated scope. |
| Stellar Core `v24.0.0` protocol changes | Oak Security | [Stellar Core Protocol 24 Changes (2025-11-13)](https://developers.stellar.org/assets/audits/2025-11-13-oak-stellar-core-v24.0.0-protocol-24-changes.pdf) | Version-specific upstream protocol-change review. |
| Stellar Core `v23.0.0` protocol changes | Oak Security | [Stellar Core Protocol 23 Changes (2025-10-17)](https://developers.stellar.org/assets/audits/2025-10-17-oak-stellar-core-v23.0.0-protocol-23-changes.pdf) | Version-specific upstream protocol-change review. |
| Stellar Soroban Core `v20.0.0` | Veridise | [Stellar Soroban Core (2024-01-03)](https://developers.stellar.org/assets/audits/2024-01-03-veridise-stellar-core-v20.0.0-soroban.pdf) | Version-specific upstream Soroban/Core review. |

**AION X applicability:** These reports are evidence about the named Stellar upstream components only. They do not establish that AION X uses any of these exact versions, that its deployed dependencies are covered, or that AION X's API, frontend, wallet boundary, policy engine, issuer configuration or operational controls have been audited. Before relying on an entry, record AION X's actual dependency versions and verify that the report scope covers the exact features in use. Do not describe AION X as audited on this basis.

## 7. Soroban Security Audit Bank

The Stellar Development Foundation describes its Soroban Security Audit Bank as supporting eligible projects funded through the Stellar Community Fund (SCF), with eligibility and readiness conditions. AION X must not claim eligibility or free audit funding without confirming that it is an SCF-funded eligible project and satisfying the programme's current rules.

If AION X implements Soroban contracts and is eligible:
- Complete the programme's current readiness checklist.
- Confirm eligibility and co-payment terms directly with SDF.
- Submit stable source, documentation, threat model and test evidence.
- Resolve findings under the programme's current remediation terms.
- Publish the final report and retest evidence where permitted.

The programme is not a guaranteed entitlement and does not audit the entire AION X off-chain platform by default.

## 8. Pre-audit engineering readiness

Before engaging an auditor:
- Freeze scope and source commit.
- Ensure reproducible builds and dependency manifests.
- Complete unit, integration, property and negative tests.
- Test role separation and authorization failures.
- Test replay, race, idempotency and rate-limit boundaries.
- Complete STRIDE-style threat modelling.
- Document architecture, invariants and trust boundaries.
- Provide a test environment and non-production credentials.
- Remove secrets and redact personal data.
- Triage known vulnerabilities and document accepted risks.

## 9. Continuous assurance

Auditing is a point-in-time assessment. Maintain:
- Vulnerability disclosure policy and security contact.
- Triage acknowledgement and remediation targets.
- Dependency and build monitoring.
- Release-to-audit parity checks.
- Incident response and recovery exercises.
- Follow-up reviews after material changes.
- A public audit register with report links and finding status.

A bug bounty should be introduced only when scope, safe-harbour language, triage capacity and reward funding are genuinely established.

## 10. AION X audit register

Update this register only when verifiable evidence exists.

| Component | Version / commit | Auditor | Report | Status |
|---|---|---|---|---|
| AION X API | Not recorded here | None evidenced | Not published | Independent audit pending |
| AION X demo | Not recorded here | None evidenced | Not published | Independent audit pending |
| AIX issuer / asset | Not issued / version N/A | None | None | Design only |
| AIX Soroban contract | No contract asserted | None | None | Architecture decision pending |
| Stellar dependencies | Record per release | See official Stellar index | Version-specific | Verify before each release |

## 11. Official references

- [Stellar Audits index](https://developers.stellar.org/docs/networks/audits)
- [Stellar Software Versions](https://developers.stellar.org/docs/networks/software-versions)
- [Soroban Security Audit Bank](https://stellar.org/grants-and-funding/soroban-audit-bank)
- [Stellar DeFi Security Standards and Best Practices](https://stellar.org/blog/ecosystem/stellar-defi-security-standards-and-best-practices)

## 12. Final release rule

AION X must not accept material user funds or represent itself as production-ready on the basis of Stellar's own software audits. Before Mainnet AIX issuance or production use involving material customer funds, require independent AION X scope-specific audits, published findings/remediation, deployment parity, legal approval and operational readiness.

**Truthful status wording:** “AION X follows a version-specific independent audit programme. Project-specific third-party audit completion has not yet been evidenced.”
