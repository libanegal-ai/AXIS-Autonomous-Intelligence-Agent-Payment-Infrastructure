# AION X — Custody Provider Technical RFI & Security Questionnaire

**Document ID:** AION-X-RFI-CUSTODY-001  
**Version:** 1.0  
**Date:** 26 December 2026  
**Issued by:** Axis Ledger Lab Ltd (United Kingdom)  
**Project:** AION X — AI Agent Wallet & Payment Infrastructure  
**Status:** Request for Information (RFI) — non-binding, exploratory

---

## 1. Purpose and response instructions

Axis Ledger Lab Ltd invites information from digital-asset custody and wallet-infrastructure providers to assess technical suitability for AION X, an AI-agent wallet and payment infrastructure project taking a Stellar-first approach.

This RFI is for market and technical discovery only. It is not a request for binding pricing, an offer, a procurement award, a commitment to purchase, or authority to access funds, credentials, systems, or production environments. No provider is selected or preferred by this document.

Please answer each question directly. For every capability, identify its status as **Generally Available (GA)**, **limited availability**, **beta**, **roadmap**, **not supported**, or **requires a third party**. Distinguish documented product capability from roadmap statements and from a capability demonstrated specifically for AION X.

Where possible, attach or link current technical documentation, architecture diagrams, independent assurance reports, audit summaries, penetration-test summaries, certifications, service descriptions, and contractual terms. State the document date, version, scope, and any exclusions. Do not send private keys, seed phrases, credentials, customer personal data, or confidential third-party information.

Suggested response deadline: **[insert date]**.  
RFI contact: **[insert authorised business contact and email]**.

## 2. AION X project overview

AION X is being designed as an autonomous financial operating infrastructure with wallet, payment, agent identity, policy, risk, settlement, treasury, commerce, and intelligence capabilities. The initial network direction is Stellar, with USDC as the initial target asset subject to issuer, network, jurisdictional, and provider support validation.

The core execution principle is:

> AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

AION X is designed to retain its own application-level authorization, risk controls, audit evidence, and reconciliation. A custody provider would be an external signing/custody integration behind a provider-neutral interface; it must not be treated as the sole source of AION X policy authorization.

### Proposed transaction flow

1. Agent creates a payment intent.
2. AION X verifies organization, agent, wallet, and permission scope.
3. AION X validates policy, limits, allowlists, idempotency, and approval requirements.
4. Risk controls evaluate the transaction and may block or require human approval.
5. AION X creates a cryptographically bound authorization envelope.
6. The isolated signing/custody boundary independently validates the transaction before signing.
7. The signed transaction is independently parsed and verified.
8. The transaction is submitted to the intended network.
9. AION X independently verifies ledger inclusion and transaction outcome.
10. Audit, ledger, and reconciliation records are updated.

AI model processes must never receive unrestricted private-key access or be able to bypass the authorization boundary.

## 3. Initial evaluation scope

Please confirm support separately for each row. Do not infer token support from network support.

| Area | Initial requirement |
|---|---|
| Network | Stellar Testnet for evaluation; Stellar Mainnet only as a later, separately approved stage |
| Native asset | XLM, where required for fees and account operations |
| Issued asset | Stellar classic asset identified by exact asset code **and issuer** |
| Stablecoin | USDC on Stellar; identify the exact issuer, asset identifier, network, and supported transfer model |
| Token standard | Classic Stellar issued assets and Soroban SEP-41 must be answered separately |
| Wallet model | Organization treasury wallets and scoped agent wallets |
| Signing | Stellar-compatible Ed25519 signing, including any provider-specific MPC or HSM implementation |
| Transaction types | Classic payment; trustline creation/management; account setup/funding; multisignature; batch payments; fee-bump or sponsored flows if supported |
| API | Wallet creation, transaction construction or submission, policy/approval status, signing, webhooks, transaction lookup, and reconciliation |
| Evaluation boundary | Testnet only; no live customer funds, no Mainnet private keys, and no production credentials |

**USDC validation:** Please provide the exact Stellar USDC issuer address and explain how your platform prevents confusion with similarly named assets, other issuers, or other networks. A generic “USDC supported” answer is insufficient.

## 4. Technical and security questionnaire

### A. Network, asset, and Stellar transaction support

1. Which Stellar networks are supported today: Testnet, Mainnet, or both?
2. Which Stellar transaction and operation types are supported through API and through the operator console?
3. Do you support classic issued assets, trustline lifecycle operations, Soroban SEP-41 assets, and sponsored/reserve-related operations? Identify limitations per type.
4. Can the platform create, inspect, sign, submit, and retrieve Stellar XDR transactions without silently changing their intent?
5. Can you support a customer-supplied unsigned XDR flow? If yes, describe exactly what is parsed and validated before signing.
6. How do you validate source account, destination, asset code, issuer, amount, fee, sequence number, memo, timebounds, operation count, and network passphrase?
7. Can you support multisignature transactions, multiple signing parties, batch payments, and fee-bump transactions? Identify constraints.
8. How do you handle Stellar account sequence numbers, concurrent transactions, retries, timeouts, and duplicate submissions?
9. What is the process for confirming ledger inclusion and final transaction status? Which evidence fields are returned?
10. Provide a Testnet demonstration plan for a classic USDC payment, including trustline prerequisites and exact asset issuer.

### B. MPC, HSM, key generation, and signing architecture

11. Describe the cryptographic signing architecture used for Stellar Ed25519 keys. Identify whether it is MPC, HSM, multisig, a combination, or another model.
12. Where are key shares or signing keys generated, stored, processed, backed up, and recovered? Identify each party's responsibility.
13. Does any complete private key ever exist in plaintext or in one system component? If yes, under what controlled conditions?
14. Describe DKG, key-share refresh, resharing, rotation, backup, export restrictions, and recovery. State which functions are available to customers.
15. Which HSM standards, certifications, hardware boundaries, secure enclaves, or cloud security services are used? Provide scope and evidence.
16. Can a customer-hosted signer or API signer run inside the customer's own cloud/VPC? Can it run without inbound network ports?
17. What workload identity, mutual TLS, request signing, service authentication, and key-rotation mechanisms are supported?
18. Can the provider support a provider-neutral signing adapter without requiring AION X to surrender its own authorization logic?
19. Can a signer independently parse the Stellar XDR and compare every material field against a separately supplied authorization envelope?
20. Can signing be restricted to a specific wallet, network, asset issuer, destination, amount, fee ceiling, sequence, memo policy, and expiry?
21. What happens if the API, signer, policy engine, or provider control plane is unavailable during a signing request?
22. Describe insider-risk controls, privileged access, dual control, separation of duties, and access logging.

### C. Authorization, policies, and agent controls

23. Can policies be enforced before signing at organization, wallet, agent, asset, destination, and transaction levels?
24. Are per-transaction, daily, weekly, and monthly limits supported? Can limits be expressed in asset units and/or fiat-equivalent values?
25. Are destination allowlists, asset allowlists, network restrictions, velocity limits, and transaction-count limits supported?
26. Can transactions require one or more human approvals based on amount, risk, destination, or policy?
27. Can the provider enforce separation of duties so the transaction initiator cannot approve their own high-risk transaction?
28. Can policy changes themselves require multi-person approval and produce immutable or tamper-evident audit records?
29. Is there an emergency freeze, wallet suspension, signer revocation, or organization-wide stop mechanism? Describe propagation time and exceptions.
30. Can an agent be individually paused or revoked without disabling unrelated agents or wallets?
31. How are policy version, approval evidence, expiry, and idempotency identifiers bound to a signing request?
32. Can a request be rejected if the payload changes after approval, including a changed XDR, destination, asset issuer, amount, or fee?

### D. API, integration, and developer experience

33. Provide API specifications, SDK languages, sample code, sandbox access process, rate limits, and versioning/deprecation policy.
34. Which authentication schemes are supported (OAuth/JWT, request signing, mTLS, workload identity, API keys)? Which are mandatory for sensitive operations?
35. Are webhooks signed? Describe replay protection, event ordering, retry policy, delivery guarantees, and reconciliation endpoints.
36. Are idempotency keys supported for wallet creation, transaction creation, signing, and broadcast? Describe retention and conflict behavior.
37. Can AION X retrieve a complete transaction lifecycle and machine-readable reason codes for every rejection or pending state?
38. Can the platform distinguish “accepted”, “awaiting approval”, “signed”, “submitted”, “included”, “failed”, and “unknown” states?
39. What are the API availability, throughput, rate-limit, and latency commitments? Provide measured data separately from contractual SLAs.
40. Describe integration support, technical account management, incident escalation, and change-notification procedures.

### E. Independent verification, audit, and reconciliation

41. What signed transaction evidence is returned, including raw signed XDR or transaction hash where applicable?
42. Can AION X independently retrieve the transaction from Stellar Horizon or another independent network source?
43. What prevents the provider's own status response from being the only evidence of successful payment?
44. Are audit logs append-only, tamper-evident, exportable, timestamped, and attributable to human/service identities?
45. Can audit events be streamed to a customer-controlled SIEM or immutable storage?
46. What are the retention periods, export formats, deletion controls, and legal holds?
47. Can the provider support periodic balance reconciliation and transaction-level ledger reconciliation?

### F. Recovery, resilience, and portability

48. Describe disaster recovery, regional resilience, RTO, RPO, backup encryption, and recovery testing frequency.
49. What happens if a key share, signer host, mobile approver, or provider control plane is lost or compromised?
50. Can key shares be refreshed or moved to a replacement environment without changing the wallet address?
51. What customer-controlled recovery path exists if the provider ceases service, becomes insolvent, or terminates the relationship?
52. Can AION X export transaction history, audit evidence, wallet metadata, and other operational records in documented machine-readable formats?
53. What are the exit process, fees, time limits, dependencies, and restrictions?
54. Describe security incident notification timelines, customer communication, forensic support, and evidence preservation.

### G. Security assurance, compliance, and data protection

55. Provide current SOC 1/SOC 2, ISO 27001, ISO 27017/27018, penetration-test, or other relevant assurance evidence. State exact scope, issuing auditor, period, and exceptions.
56. Describe secure software development, code review, dependency scanning, vulnerability management, penetration testing, bug bounty, and remediation SLAs.
57. Describe data encryption in transit and at rest, secrets management, privileged access, and production access controls.
58. Identify data hosting regions, subprocessors, cross-border transfers, data residency options, and deletion procedures.
59. Explain the provider's regulatory status and the exact legal entity contracting with customers. Identify relevant licences, registrations, or exemptions by jurisdiction; do not rely on generic “regulated” claims.
60. Explain the division of responsibility for sanctions screening, AML controls, transaction monitoring, travel-rule obligations where applicable, customer due diligence, and suspicious activity escalation.
61. Provide insurance details relevant to custody, cyber incidents, professional liability, and crime/fidelity coverage, including exclusions and limits.
62. Provide standard contract terms covering liability caps, indemnities, service credits, termination, audit rights, subcontractors, and incident notification.

### H. Commercial model and service operations

63. Provide pricing for wallet creation, monthly wallet/account fees, transaction signing, transaction execution, API calls, webhooks, approvals, and support.
64. Identify minimum monthly commitments, setup fees, implementation fees, minimum balances, volume tiers, and any hidden or pass-through network costs.
65. Are Testnet evaluation and proof-of-capability access free? If not, provide the full cost.
66. Identify supported customer geographies, onboarding requirements, excluded jurisdictions, and any restrictions relevant to a UK-incorporated technology company.
67. Provide standard and premium support hours, response targets, escalation contacts, and service status page.
68. Identify any roadmap dependencies, third-party providers, and material planned product changes during the next 12 months.

## 5. Mandatory proof-of-capability (Testnet only)

Shortlisted providers will be asked to demonstrate the following using test assets and non-production credentials only:

1. Create or configure a dedicated Stellar Testnet wallet.
2. Confirm the exact network passphrase and supported asset identifiers.
3. Create or confirm the trustline for the exact test issued asset.
4. Submit a transaction intent from AION X containing organization, wallet, network, source, destination, asset code, issuer, amount, fee ceiling, sequence, timebounds, idempotency key, policy version, approval receipt, and expiry.
5. Demonstrate that a modified destination, issuer, amount, fee, network, or expired authorization is rejected before signing.
6. Demonstrate that a paused agent, frozen wallet, exceeded limit, missing approval, replayed request, and duplicate idempotency key cannot trigger signing or broadcast.
7. Demonstrate the signer-side transaction parsing and authorization comparison.
8. Return signed XDR and transaction hash; AION X independently parses and verifies the signed transaction.
9. Broadcast to Stellar Testnet and independently verify ledger inclusion using a network source independent of the custody provider's transaction-status API.
10. Demonstrate timeout, retry, duplicate submission, provider outage, and reconciliation behavior.
11. Demonstrate audit evidence for each stage, including denied attempts.
12. Demonstrate the recovery and emergency freeze process without exposing any secret key material.

**Acceptance rule:** a provider's dashboard screenshot or verbal assurance alone is not proof. The evaluation requires reproducible test evidence, API responses, transaction hashes, independently verifiable Testnet records, and documented limitations.

## 6. Required evidence register

Please provide an evidence index with the following columns:

| Evidence ID | Evidence requested | Document / URL | Version and date | Scope / exclusions | Confidentiality |
|---|---|---|---|---|---|
| E-01 | Stellar network and asset support matrix | | | | |
| E-02 | Stellar signing architecture and Ed25519 support | | | | |
| E-03 | MPC/HSM architecture and key lifecycle | | | | |
| E-04 | API and webhook documentation | | | | |
| E-05 | Policy and approval controls | | | | |
| E-06 | Independent assurance reports | | | | |
| E-07 | Penetration-test summary and remediation status | | | | |
| E-08 | Disaster recovery and business continuity | | | | |
| E-09 | Data protection and subprocessor list | | | | |
| E-10 | Contract, SLA, insurance and pricing schedule | | | | |

## 7. Standard response template

For each numbered question, provide:

- **Response:** direct answer.
- **Capability status:** GA / limited / beta / roadmap / unsupported / third party.
- **Evidence:** document name, URL or attachment reference, version, date, and relevant section.
- **Dependencies:** network, asset, geography, plan tier, third party, or customer-operated component.
- **Limitations:** explicit exclusions, throughput limits, operational constraints, and known risks.
- **AION X Testnet proof:** how the claim can be demonstrated.

Please identify the legal entity that would contract with Axis Ledger Lab Ltd and the location of the team responsible for the proposed service.

## 8. Preliminary evaluation framework

AION X intends to use a consistent 0–5 evidence-based scoring model after receiving comparable responses and completing technical proof. **No provider has been scored or selected in this RFI.**

| Evaluation dimension | Weight |
|---|---:|
| Stellar network, asset, and transaction coverage | 15% |
| Signing architecture, MPC/HSM, and key lifecycle | 20% |
| Policy enforcement and agent authorization fit | 20% |
| API, integration, and developer experience | 10% |
| Independent verification, audit, and reconciliation | 10% |
| Recovery, resilience, and portability | 10% |
| Security assurance, compliance, and data protection | 10% |
| Commercial fit and support | 5% |
| **Total** | **100%** |

Scoring guide: **0** = no evidence / unsupported; **1** = major gaps; **2** = partial capability with material constraints; **3** = meets baseline with evidence; **4** = strong capability with verified evidence; **5** = excellent, independently evidenced capability with demonstrated AION X Testnet fit.

A capability marked roadmap or beta must not receive the same evidential score as a generally available and demonstrated capability. Material security, legal, geographic, or asset-support blockers may disqualify a provider regardless of weighted score.

## 9. Provider-specific clarification requests

Please answer the common questionnaire above and the applicable clarification items below.

### Utila
- Confirm current Stellar support for Testnet and Mainnet, classic issued assets, exact USDC issuer, trustlines, raw XDR transactions, multisignature, and batch transfers.
- Explain MPC co-signer behavior for Stellar Ed25519, customer-side controls, and whether AION X can independently validate transaction intent before signing.
- Provide current API documentation for Stellar transaction construction, approval states, webhooks, and Testnet proof.

### Fordefi
- Confirm Stellar support by network and asset type, including classic issuer assets and SEP-41.
- Explain API Signer deployment, customer-held MPC share, signer isolation, recovery, and the exact Stellar Ed25519 signing flow.
- Explain how raw Stellar XDR is parsed and policy-checked before signing, and provide Testnet evidence for the intended USDC flow.

### Fireblocks
- Confirm the exact supported Stellar signing and custody workflow, including Stellar Testnet, classic issuer assets, USDC issuer, trustlines, and Ed25519/MPC key configuration.
- Provide a Stellar-specific proof rather than relying solely on general EdDSA or support for other Ed25519 networks.
- Explain transaction authorization, customer-controlled signing boundaries, recovery, and the API path for independent verification.

### Crossmint
- Confirm current Stellar support for the required network and asset types, including exact USDC issuer, classic assets, and SEP-41.
- Explain whether the proposed AION X use case uses programmable smart-contract wallets, externally owned accounts, MPC, HSM, or another signing model.
- Clarify the extent to which wallet-level rules are enforced onchain, and the implications for classic Stellar payments, key portability, and independent verification.

## 10. Confidentiality and legal notice

This RFI contains a high-level description of a proposed product architecture. It intentionally excludes credentials, private keys, customer information, confidential algorithms, and detailed security-sensitive implementation secrets. Recipients must treat any information explicitly marked confidential in their response according to a separately agreed confidentiality arrangement; this RFI alone does not create an NDA.

Axis Ledger Lab Ltd may amend, pause, or discontinue this information-gathering exercise, request clarifications, invite demonstrations, or evaluate additional providers. It is not obliged to proceed with any provider or to disclose evaluation outcomes. Each party bears its own costs unless separately agreed in writing.

Nothing in this document should be interpreted as legal, regulatory, investment, custody, security-certification, or financial advice, or as evidence that AION X is authorised to provide regulated financial or custody services. Any future deployment will require jurisdiction-specific legal review, compliance assessment, security testing, operational readiness, and explicit approval.

---

**End of RFI — AION-X-RFI-CUSTODY-001**
