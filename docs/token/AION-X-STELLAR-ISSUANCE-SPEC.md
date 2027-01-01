# AION X — AIX Stellar Issuance Technical Specification

**Version:** 1.0 | **Status:** Design specification; no token issuance claimed.

## 1. Objective
Define the engineering work required to evaluate and safely issue the proposed AIX asset on Stellar. Initial implementation must remain on Testnet until formal Mainnet release approval.

## 2. Architecture decision
Evaluate:
- Stellar classic issued asset (issuer + distribution account).
- Stellar Asset Contract (SAC) exposure for Soroban-compatible interactions.
- Custom Soroban token contract only if a documented requirement cannot be met by standard asset/SAC capabilities.

Prefer the least complex interoperable design. Do not assume custom contract deployment is necessary.

## 3. Proposed parameters
- Display name: AION X Utility Token.
- Asset code candidate: AIX (confirm Stellar asset-code constraints and uniqueness in the target ecosystem).
- Maximum supply target: 1,000,000,000 units.
- Decimal precision: decide and document before issuance; do not silently change later.
- Network: Stellar Testnet for prototype.
- Issuer: controlled by Axis Ledger Lab Ltd. only after legal and governance authorization.

## 4. Account topology
Separate issuer and distribution accounts. Define treasury, grants and liquidity accounts separately. Publish verified public addresses only after they are created and approved. Never store secret seed phrases in source control, frontend bundles, logs or documentation.

## 5. Issuer configuration decision record
Before asset creation, explicitly decide and document:
- Authorization required / authorization revocable.
- Clawback enabled or disabled, if supported and appropriate.
- Freeze, clawback and revocation policy.
- Multisignature signer set and thresholds.
- Master key and low/high threshold settings.
- Account merge restrictions and recovery.
- Trustline onboarding and distribution process.

These controls have legal and user consequences. Obtain counsel and security review before selecting them. Do not imply a setting can be changed later if the protocol makes it irreversible.

## 6. Issuance workflow
1. Approve specification and legal perimeter.
2. Create Testnet issuer and distribution accounts.
3. Configure signers and thresholds.
4. Create asset with proposed code.
5. Establish distribution trustline.
6. Issue only the approved Testnet quantity.
7. Verify issuer, asset code, balances and transactions independently through Horizon.
8. Test wallet display, transfer, trustline removal and failure cases.
9. Record transaction hashes, ledger numbers, timestamps and environment.
10. Obtain independent review before considering Mainnet.

## 7. Integration boundaries
AIX balance display must not grant wallet-signing authority. AION X API must not hold issuer secret keys or use an agent credential to issue or distribute tokens. Issuance operations should be segregated into a controlled administrative process.

## 8. Test plan
Test correct issuer/asset identification, decimals, trustline behavior, authorized and unauthorized transfers, insufficient balance, fees, multisig enforcement, signer rotation, network errors, Horizon pagination, duplicate requests, idempotency and reconciliation.

## 9. Evidence
Record network, issuer public key, asset code, distribution account, supply, transaction hashes, ledger sequence, timestamps, code/configuration version, reviewers and test results. Clearly label Testnet evidence.

## 10. Release gate
No Mainnet issuance until architecture, issuer permissions, key custody, legal review, security assessment, disclosures, treasury controls and operational readiness are approved.

## 11. Version-specific audit and deployment parity

Before Mainnet issuance, apply [AION-X-STELLAR-SECURITY-AUDIT-POLICY.md](AION-X-STELLAR-SECURITY-AUDIT-POLICY.md). Freeze and record the exact issuer configuration, source commit, artifact/WASM hash (if applicable), Stellar network, SDK/CLI versions, dependencies and deployed identifiers. An audit applies only to the version and scope in its report.

Check the official [Stellar Audits index](https://developers.stellar.org/docs/networks/audits) and [Software Versions](https://developers.stellar.org/docs/networks/software-versions) for each dependency. If the exact version is not listed as audited, record that no published audit evidence was located for that version. Do not infer AION X audit coverage from audits of Stellar Core, Soroban Host, SDK, RPC or Horizon.

If a Soroban contract is implemented, assess eligibility for the [Soroban Security Audit Bank](https://stellar.org/grants-and-funding/soroban-audit-bank) separately. The programme is described for eligible SCF-funded projects; eligibility and current terms must be confirmed with SDF. It is not guaranteed funding and does not automatically cover the off-chain API or demo.
