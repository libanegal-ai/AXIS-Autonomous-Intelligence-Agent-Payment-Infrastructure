# AION X — Stellar Hacks: Full Orbit 2026 Alignment

**Project:** AION X — Autonomous Agent Payment Guard for Stellar  
**Company:** Axis Ledger Lab Ltd  
**Event:** Stellar Hacks: Full Orbit — The 2026 Year in Review Hackathon  
**Window:** 14–29 December 2026  
**Status:** Submission alignment plan; not proof of eligibility or completed submission.

## 1. Strategic fit

Full Orbit is an open-theme Stellar hackathon. AION X should not attempt to demonstrate its entire long-term financial operating infrastructure. The strongest and most credible hackathon slice is one narrow, complete agent-payment workflow.

**Submission positioning:** AION X is a policy-governed payment guard for AI agents on Stellar. It validates who may pay, what they may pay, to whom, and under which approval rules; binds that authorization to the exact Stellar transaction; and independently verifies the on-chain result.

This aligns most directly with agent payments and Stellar stablecoin/payment infrastructure. It does not require claiming adoption of every 2026 ecosystem feature.

## 2. Minimum end-to-end demo

1. Start the AION X API and demo interface.
2. Show a demo organisation and agent with limited permissions.
3. Submit one permitted payment intent using a Testnet asset with its exact issuer address.
4. Show policy evaluation and authorization decision.
5. Show a negative case — such as an unapproved destination, exceeded limit, frozen wallet, altered XDR or expired authorization — being rejected.
6. Obtain human-controlled or isolated signer approval. The AI process must not receive secret key material.
7. Submit the signed transaction to Stellar Testnet.
8. Display the transaction hash and a Stellar explorer or Horizon reference.
9. Independently fetch and compare network, source, destination, asset code, issuer, amount, success status and ledger sequence.
10. Show the audit trail and distinguish submitted from confirmed and reconciled.

A prototype that stops at unsigned XDR construction is useful technical work, but it is not a complete payment product and does not establish the required on-chain proof.

## 3. Current evidence versus remaining work

| Requirement | Evidence in current development branch | Status |
|---|---|---|
| Public repository | Public GitHub repository and source tree | Present; verify final licence/link |
| Clear README | Updated Full Orbit project positioning | Present in this branch |
| Stellar integration | Stellar SDK dependency and Testnet Horizon gateway | Foundation present |
| Testnet account read | Gateway account snapshot retrieval | Code present; runtime proof required |
| Unsigned payment construction | SDK builds classic payment XDR and local hash | Code present; not signed |
| Policy and authorization | Financial policy and signing-boundary modules | Partial; integrated runtime proof required |
| Independent XDR verification | XDR verifier and tests | Code foundation; live proof required |
| Custody signer | Provider-neutral interface and coordinator | Interface only; no concrete signer |
| Testnet broadcast | No concrete live submission path in this baseline | Missing |
| Transaction hash and ledger proof | No verified live payment evidence recorded | Missing |
| Judge-friendly one-command demo | No complete end-to-end demo command | Missing |

Do not claim a Testnet payment until a real transaction hash is recorded and independently checked. A mocked response, unit test, locally computed hash or unsigned XDR is not a network transaction.

## 4. Scope control

### Include in the MVP

- Agent identity and narrowly scoped payment permission.
- Payment intent with exact network and asset issuer.
- Spending policy and recipient allowlist.
- Human approval gate.
- Stellar Testnet classic payment path.
- Isolated or user-controlled signing.
- Independent transaction verification.
- Audit trail and reproducible negative tests.

### Defer

- 26 intelligence engines as separate services and all eight proposed product surfaces.
- Multi-chain production support.
- Mainnet funds or production USDC claims.
- Vendor selection or production custody integration.
- Cross-chain bridges, DeFi, tokenized RWAs, ZK privacy, oracles and Soroban contracts unless the core Testnet payment flow is already complete and evidenced.

The hackathon is open-theme; technology breadth is not a substitute for a working product.

## 5. Judging alignment

| Criterion | Weight | Evidence to show |
|---|---:|---|
| Working product | 30 | Reproducible demo, Testnet transaction hash, independent ledger verification, negative tests |
| Innovation | 25 | Agent-initiated payment constrained by policy, human approval and signer-side transaction-intent validation |
| Market fit | 25 | AI-agent developers, fintech/payment teams and businesses automating controlled payouts |
| Code quality | 20 | Readable modules, tests, reproducible setup, no committed secrets, clear status and limitations |

Priority order: finish one full Testnet payment; make policy rejection visible; show the exact asset issuer; provide independent network evidence; make judge setup deterministic; document all mocked and incomplete components. No score or placement can be guaranteed.

## 6. Submission checklist

- [ ] Confirm official participant registration and submission workflow.
- [ ] Confirm eligibility under official rules for every entrant and prize recipient.
- [ ] Confirm repository visibility and open-source licence.
- [ ] README explains product, users, setup, environment variables and one start command.
- [ ] Demo works from a clean clone.
- [ ] Testnet payment succeeds and transaction hash is recorded.
- [ ] Hash is independently viewable and matches the exact payment intent.
- [ ] Include Soroban contract IDs only if a Soroban contract is actually deployed; a classic payment app must not invent a contract ID.
- [ ] Include negative-path evidence and clear limitations.
- [ ] Optional demo video shows the same reproducible build.
- [ ] Submit before the official deadline.

## 7. Security and truthfulness rules

- Never request or expose a seed phrase, private key or recovery code in chat, README, demo recording or public issue.
- Do not commit .env files, credentials or private keys.
- Do not use Mainnet funds for the demo without separate approval and appropriate controls.
- Do not call a locally constructed transaction hash a Testnet transaction hash.
- Do not call unsigned XDR a payment.
- Do not describe a provider-neutral interface as an integrated custody provider.
- Do not claim regulatory approval, custody authorisation, security certification or production readiness.
- Identify mock services and simulated states in the README and demo.

## 8. Submission identity

**Name:** AION X — Autonomous Agent Payment Guard for Stellar  
**Short description:** Policy-governed payment execution for AI agents on Stellar Testnet, with human approval and independent transaction verification.  
**Category:** AI Agents · Payments · Developer Infrastructure  
**Tagline:** Intelligence That Pays. Infrastructure That Trusts. Payments That Scale.

**Submission portal:** https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail  
**Event information:** https://www.risein.com/programs/stellar-hacks-full-orbit

---

**Status:** Alignment documentation prepared. The repository evidence reviewed for this document does not yet demonstrate a complete on-chain payment product.