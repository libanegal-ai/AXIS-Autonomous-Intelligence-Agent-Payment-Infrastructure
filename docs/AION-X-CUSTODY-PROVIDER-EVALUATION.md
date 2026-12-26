# AION X — Custody Provider Evaluation Matrix

**Document ID:** AION-SEC-CUSTODY-002  
**Version:** 0.1  
**Status:** Preliminary Desk Research — Vendor Due Diligence Required  
**Date:** 26 December 2026  
**Decision scope:** Stellar-first MPC/HSM custody and signing providers

## 1. Executive recommendation

Do not select or contract a provider yet. Based on publicly available first-party documentation reviewed for this preliminary matrix, the recommended shortlist for formal technical due diligence is:

1. **Utila — first technical evaluation candidate** for institutional Stellar operations. Its public documentation describes Stellar classic-asset and SEP-41 payment flows, MPC signing, sponsored fee handling, policy checks, and approval states.
2. **Fordefi — second technical evaluation candidate** for institutional MPC wallets and API-driven transaction lifecycle. Its documentation lists Stellar Mainnet and Testnet, XLM, classic issuer assets, Soroban SEP-41 tokens, MPC wallet infrastructure, and an API Signer option.
3. **Fireblocks — third candidate / commercial and protocol validation**. Stellar's ecosystem directory lists Fireblocks as a Stellar custody provider, and Fireblocks documents MPC-CMP and EdDSA key support. The exact Stellar-specific Ed25519 wallet, transaction, recovery, and API capabilities must be demonstrated in a technical workshop before scoring it as a confirmed fit.
4. **Crossmint — adjacent programmable-wallet candidate**, not yet a confirmed institutional MPC custody equivalent. Its documentation describes programmable wallets, agent wallets, HSM and other signer options, and Stellar recovery methods; the precise Stellar signer model, custody responsibility, and policy enforcement must be established.

This is a shortlist for evaluation, not a provider endorsement. Public documentation does not establish pricing, contractual service levels, legal/regulatory status for AION's intended business model, customer eligibility, or the availability of every feature in every region.

## 2. Evaluation principles

AION X must remain the authorization and evidence layer. The custody provider is a signing execution dependency, not the sole authority for whether an agent should pay.

Mandatory requirements:
- Stellar Mainnet and Testnet support, including classic issued assets identified by both code and issuer.
- Ed25519 signing for classic Stellar accounts; Soroban/SEP-41 support if included in the initial scope.
- MPC or a clearly documented HSM-backed signing design, with provider-side separation of duties.
- API/workload identity, least privilege, policy/approval hooks, and audit export.
- Signed transaction/XDR retrieval or independently verifiable transaction evidence.
- Clear recovery and exit path without uncontrolled key exposure.
- Durable idempotency, safe retry semantics, and transaction lifecycle status.
- Documented incident response, resilience, data handling, subcontractors, and contractual accountability.

Disqualifiers:
- AI model or ordinary application server can access raw private keys or seed phrases.
- Provider cannot bind signing to exact transaction intent and authorization.
- No credible recovery/exit process or no way to independently verify signed transaction contents.
- Mainnet support is implied but cannot be demonstrated in a controlled technical test.
- Provider requires AION to trust a broadcast response as final settlement evidence.

## 3. Preliminary comparison

| Provider | Stellar evidence in public docs | Custody / signing model evidence | AION fit | Main diligence issue |
|---|---|---|---|---|
| Utila | Explicit Stellar classic-asset and SEP-41 transaction guides; MPC handles sender and sponsor signatures | MPC signing, vault policy/approval states described | High preliminary fit for institutional payments | Verify Ed25519 key lifecycle, Testnet/Mainnet coverage, APIs, recovery, independent XDR verification, contract and pricing |
| Fordefi | Explicit Stellar Mainnet and Testnet; XLM, classic issuer assets and SEP-41 listed | Institutional MPC; API Signer can run in customer environment and hold an MPC share | High preliminary fit for API-driven signing | Understand EdDSA recovery format, operational dependence, signer deployment, exact policy binding and key export/recovery ceremony |
| Fireblocks | Listed by Stellar ecosystem as custody provider | Fireblocks documents MPC-CMP and MPC EdDSA key algorithm support | Potentially high, subject to proof | Public EdDSA examples do not by themselves prove the exact Stellar workflow; request Stellar-specific demo and recovery evidence |
| Crossmint | Stellar wallet and recovery support documented; Stellar appears in product ecosystem | Programmable wallets; signer options include HSM and other methods | Strong adjacent fit for agent/embedded wallet surfaces | Establish exact custody model, signer algorithm, institutional treasury suitability, policy controls and operational key boundary |

### Evidence interpretation

- **Utila:** Its Stellar sponsored classic-asset guide states that sender and sponsor signatures are both required and that Utila performs both using MPC in one API call. It describes policy/approval flow before the two signing sessions and broadcast.
- **Fordefi:** Its supported-chain documentation lists Stellar Mainnet and Testnet and XLM, classic issued assets, and SEP-41 tokens. Its API Signer documentation says the customer can run the signer in its own environment; that signer holds an MPC share and participates in signing. Its Stellar recovery documentation describes a special recovery tool for its non-standard MPC EdDSA key derivation. This recovery design needs a formal security review because the recovery procedure handles recovered private material.
- **Fireblocks:** Stellar's own ecosystem directory lists Fireblocks for custody. Fireblocks describes MPC-CMP and separate MPC key shares, while its developer docs identify an MPC EdDSA Ed25519 algorithm. These separate facts do not replace a demonstration of Stellar asset support and signing behavior end-to-end.
- **Crossmint:** Its wallet documentation includes AI agent wallets, treasury wallets, policy controls, HSM and other signer options, and no-vendor-lock-in claims. Its recovery guide explicitly includes Stellar recovery methods. This is promising for embedded/agent wallets, but it must not be assumed to be the same product or custody model as an institutional MPC treasury vault.

## 4. Weighted scoring model

Use this scoring model only after vendors answer the same RFI and demonstrate the same test cases. Current scores are intentionally **Not Scored** because public documentation is insufficient to make a fair commercial/security ranking.

| Criterion | Weight | Evidence required |
|---|---:|---|
| Stellar protocol and asset support | 20% | Live demo on Testnet; classic asset code+issuer; trustlines; Soroban only if required |
| Key custody and cryptographic design | 20% | DKG/MPC design, HSM boundary, share locations, threshold, Ed25519 implementation, independent review |
| Policy and authorization integration | 15% | Exact transaction binding, approvals, limits, deny rules, policy versioning, signer-side enforcement |
| Recovery, portability and exit | 15% | Recovery ceremony, share loss, provider outage, key migration, export restrictions and tested exit |
| API, reliability and operations | 10% | Workload identity, mTLS, idempotency, webhooks, retries, status semantics, SLA and support |
| Audit, compliance and assurance | 10% | Audit export, SOC/ISO reports and scope, penetration testing, incident response, data residency |
| Commercial and legal fit | 10% | Setup and usage fees, minimums, contract term, liability, indemnities, termination, regional eligibility |

Score each criterion 0–5:
- 0 = absent / unacceptable
- 1 = unsupported claim or major gap
- 2 = partial evidence / material workaround
- 3 = meets baseline with documented limitations
- 4 = strong evidence and demonstrated controls
- 5 = independently validated and contractually supported

Weighted result = sum(score ÷ 5 × criterion weight). Do not award a score based solely on marketing material.

## 5. Required vendor questionnaire

### Cryptography and custody
1. Which exact signature scheme and key derivation are used for Stellar classic accounts?
2. Is distributed key generation supported? How many shares, what threshold, and which parties control each share?
3. Which shares are protected by HSM, secure enclave, or other hardware boundary?
4. Can the provider support Ed25519 today and provide a roadmap for Stellar smart-account / post-quantum signer evolution?
5. Can AION independently verify the returned XDR and signature without trusting provider-side transaction parsing?

### Policy and authorization
6. Can signing be restricted to an AION-signed, short-lived authorization envelope?
7. Can the provider bind signing to exact source, destination, asset code+issuer, amount, fee, memo, sequence and transaction hash?
8. Can provider policy require separate human approval and enforce velocity and withdrawal limits?
9. How are policy changes protected from a compromised API credential or administrator?

### Recovery and resilience
10. What happens if one MPC node, one customer device, one API signer, or the provider control plane is unavailable?
11. Can shares be refreshed or reshared without changing the public key?
12. Can AION exit without exposing a complete private key to ordinary application infrastructure?
13. What is the tested recovery process for Stellar classic assets and Soroban assets?
14. What is the process for suspected compromise, key rotation, emergency freeze, and incident notification?

### Commercial, legal and regional
15. What are setup fees, monthly minimums, per-wallet fees, signing fees, and support tiers?
16. Which legal entity contracts with AION, and which regions/countries can be onboarded?
17. What customer due diligence, licensing assumptions, transaction monitoring, sanctions controls, and Travel Rule obligations apply?
18. What are data residency, subprocessors, retention, audit access, liability, and termination terms?

## 6. Proof-of-capability test plan

Each shortlisted provider must complete a controlled Stellar Testnet proof before selection:

1. Create a dedicated test workspace and least-privilege workload identity.
2. Generate a Testnet wallet using the provider's documented custody process.
3. Demonstrate asset and issuer identification; do not rely on asset code alone.
4. Build an unsigned transaction in AION and bind its digest and all fields to an authorization envelope.
5. Attempt an altered destination, amount, issuer, fee, memo, sequence, and expired authorization; every altered request must be rejected before signing.
6. Demonstrate required human approval and separation of requester/approver.
7. Sign only the approved transaction and return signed XDR or equivalent verifiable evidence.
8. Independently parse and verify the signed envelope in AION.
9. Broadcast and independently verify ledger inclusion and final transaction result.
10. Test duplicate request, provider timeout, broadcaster timeout, and recovery without duplicate payment.
11. Test emergency freeze and credential revocation.
12. Execute a documented recovery/exit exercise using test funds only.

No Mainnet keys or funds are to be introduced during this proof.

## 7. Proposed AION X architecture fit

Preferred integration pattern:

AION Agent / User → AION API → AION Policy + Approval → Durable Authorization Service → Isolated Signer → Provider MPC/HSM Adapter → Signed XDR Verification → Stellar Broadcaster → Independent Ledger Verifier → AION Audit & Reconciliation.

The provider must not replace AION's own:
- tenant and agent authorization,
- transaction policy and approval logic,
- durable idempotency and replay protection,
- independent XDR parsing and signature verification,
- network evidence verification and reconciliation,
- immutable audit evidence and incident controls.

The AION provider adapter should be replaceable. Keep vendor-specific SDKs and credentials behind an isolated adapter and do not leak provider models into the core ledger or policy domain.

## 8. Preliminary decision

**Shortlist Utila and Fordefi for first-round technical workshops.** Invite Fireblocks to a Stellar-specific proof session if commercial access and documentation are available. Keep Crossmint as a separate evaluation track for embedded and AI-agent wallet surfaces rather than assuming it is the treasury custody winner.

This recommendation is provisional and based on first-party public documentation only. It is not financial, legal, regulatory, or security advice; it is an engineering procurement recommendation. No vendor has been contacted, approved, contracted, or integrated by this document.

## 9. Sources

- Stellar ecosystem service providers: https://stellar.org/ecosystem/service-providers
- Stellar signatures and multisig: https://developers.stellar.org/docs/learn/fundamentals/transactions/signatures-multisig
- Utila — Stellar sponsored classic asset payment: https://docs.utila.io/reference/stellar-sponsored-classic-asset-payment
- Fordefi — developer API overview: https://docs.fordefi.com/developers/api-overview
- Fordefi — supported blockchains: https://docs.fordefi.com/user-guide/manage-chains/supported-blockchains
- Fordefi — API Signer: https://docs.fordefi.com/developers/getting-started/set-up-an-api-signer
- Fordefi — Stellar recovery: https://docs.fordefi.com/user-guide/backup-and-recover-private-keys/recovery/recover-stellar-funds
- Fireblocks — custody and risk principles: https://www.fireblocks.com/principles
- Fireblocks — EdDSA / Ed25519 key algorithm: https://ncw-developers.fireblocks.com/docs/multiple-algorithms
- Crossmint — programmable wallets: https://docs.crossmint.com/wallets/overview
- Crossmint — Stellar recovery methods: https://docs.crossmint.com/wallets/guides/recovery/manage-recovery-methods

All product capabilities and commercial terms must be revalidated directly with each provider before procurement.
