# AION X — AIX Utility Token Whitepaper

**Version:** 1.0 | **Date:** 2027-01-01 | **Owner:** Axis Ledger Lab Ltd.  
**Ticker:** AIX (proposed) | **Network:** Stellar (proposed)  
**Status:** Design proposal — not issued, not listed, no public sale authorized.

## 1. Executive summary
AION X is governed AI-agent payment and financial infrastructure. It separates an agent's ability to initiate a payment intent from the authority to approve, sign, execute and independently verify a transaction. The proposed AIX token is an optional utility layer for eligible ecosystem services. It does not replace XLM, confer ownership of customer funds, guarantee returns or grant agents signing authority.

**Core principle:** AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

## 2. Problem and solution
AI agents can automate workflows, but financial use requires least-privilege access, explicit policy checks, distinct human approval where required, wallet-owner signing, transaction verification and auditable records. AION X proposes an end-to-end governed workflow: agent credential → payment intent → policy evaluation → distinct human approval → wallet-owner signing → Stellar execution → Horizon verification → reconciliation.

An agent credential is not a private key. It must not approve its own request, link a wallet, sign, broadcast, reserve a transaction hash, reconcile or access wallet keys.

## 3. Ecosystem
1. **AION Agent Wallet:** governed wallet workflows and permission boundaries.
2. **AION Payment Infrastructure:** intents, policy, approvals, signing handoff and verification.
3. **AION Payments Intelligence:** monitoring, analytics and reconciliation.
4. **AION Treasury & Interoperability:** treasury workflows and research into other networks; no additional production chain is implied.
5. **AION Trust & Security:** identity, access control, auditability and independent evidence.

## 4. Proposed token specification
| Attribute | Proposal |
|---|---|
| Name | AION X Utility Token |
| Ticker | AIX (subject to availability and legal review) |
| Network | Stellar |
| Maximum supply target | 1,000,000,000 AIX |
| Inflation | None proposed |
| Initial environment | Testnet |
| Mainnet | Only after release gates |
| Public sale | Not authorized |
| Price / return | No price or return promise |

The supply is a planning target, not an on-chain fact. Issuer, asset code, distribution accounts and supply must be independently verified before any claim of issuance.

## 5. Utility design
Potential utilities, subject to implementation and legal approval:
- Optional platform service credits and API access.
- Eligible agent-runtime and workflow service usage.
- Enterprise feature access and integration services.
- Developer grants under published criteria.
- Non-custodial ecosystem consultation or governance.
- Selected reporting, audit and verification service access.

AIX must not be mandatory for basic payment functionality, customer access to funds or legal rights. Network fees on Stellar remain payable in XLM. Holding AIX does not bypass policies, identity checks, human approvals or wallet-owner signing.

## 6. Proposed token allocation
| Allocation | Share | Amount |
|---|---:|---:|
| Ecosystem and product adoption | 25% | 250,000,000 |
| Treasury and strategic reserve | 20% | 200,000,000 |
| Team and long-term contributors | 15% | 150,000,000 |
| Enterprise and ecosystem partners | 10% | 100,000,000 |
| Community and developer grants | 10% | 100,000,000 |
| Liquidity reserve | 10% | 100,000,000 |
| Security and infrastructure | 5% | 50,000,000 |
| User adoption incentives | 5% | 50,000,000 |
| **Total** | **100%** | **1,000,000,000** |

These are proposed allocations, not minted balances, commitments or sales. No allocation should be distributed until legal, governance, custody and disclosure controls are approved.

## 7. Vesting proposal
- Team: 12-month cliff, then 36-month linear vesting.
- Partners: 6–12-month cliff, then 24–36-month vesting, contract-specific.
- Grants: milestone-based release with public criteria.
- Treasury: controlled releases under a board-approved mandate.
- Liquidity: gradual deployment with public risk disclosure.
- Adoption incentives: eligibility rules, anti-abuse controls and published reporting.

Final schedules require legal review and enforceable lock-up implementation.

## 8. Stellar architecture
The engineering review should compare a Stellar issued asset and Stellar Asset Contract (SAC) approach against a custom Soroban contract. Prefer the simplest standards-compatible architecture that meets the requirements. Document asset code, issuer, distribution account, authorization flags, trustline behavior, decimals, transfer restrictions (if any), upgradeability and recovery procedures. Do not claim SEP-41 compatibility until tested against the selected implementation.

Issuer and distribution accounts should be separated. Key custody, multisignature thresholds, signer rotation, recovery and emergency procedures must be specified. Authorization, revocability, clawback or freeze features require explicit disclosure and legal review before issuance; these choices can have irreversible or user-impacting consequences.

## 9. Treasury and governance
Treasury mandates must define permitted uses, budget limits, signer roles, quorum, conflict-of-interest rules, emergency powers, reporting cadence and independent review. No single person should be able to unilaterally move material treasury balances. Governance token voting, if introduced, is advisory unless legal authority is expressly established. Token votes cannot override customer consent, payment policies or security controls.

## 10. Security and assurance
Required controls include threat modelling, secure key custody, multisignature review, issuer configuration review, API and contract testing, dependency monitoring, incident response, recovery drills and independent assessment. Publish findings and remediation status. This whitepaper does not claim an independent audit or certification.

## 11. Compliance
The label “utility token” does not determine legal classification. Before issuance, sale, listing or cross-border distribution, qualified counsel must assess relevant jurisdictions, securities/financial-promotion rules, payments and e-money laws, AML/KYC, sanctions, consumer protection, tax, custody, privacy and marketing restrictions. No public offering is authorized by this document.

## 12. Roadmap and launch gates
1. Design: requirements, tokenomics, legal perimeter and threat model.
2. Testnet: issuance prototype, wallet display, transfer tests and supply verification.
3. Utility proof: working service integration, user testing and commercial demand.
4. Assurance: independent security review, key-management review and legal sign-off.
5. Mainnet readiness: governance approval, disclosures, operational controls and rollback/incident plans.
6. Controlled launch: only after all prior gates pass; gradual distribution and ongoing reporting.

## 13. Success metrics
Measure active users of token-enabled services, enterprise pilots, repeat usage, API consumption, service revenue, grant outcomes, treasury transparency, reconciliation accuracy and security remediation. Token price or trading volume is not a product success metric.

## 14. Risk factors
Technical failures, key compromise, regulatory changes, inadequate demand, liquidity constraints, governance capture, market volatility, third-party dependencies and execution delays may materially affect the project. AIX may never be issued or may have no secondary-market liquidity.

## 15. Disclaimer
This is a proposed design document, not an offer, solicitation, investment recommendation, legal opinion or promise of financial return. All token parameters remain subject to technical feasibility, legal advice, governance approval and independent validation. No token issuance, listing, audit or regulatory approval is claimed.

**AION X — Intelligence That Acts. Payments That Verify. Infrastructure That Scales.**