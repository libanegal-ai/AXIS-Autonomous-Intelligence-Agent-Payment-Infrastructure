# AION X — Treasury Management and Control Policy

**Version:** 1.0 | **Status:** Proposed; approval required.

## 1. Purpose
Establish custody, spending, reporting and risk controls for any future AIX treasury. No treasury balance or wallet is claimed to exist by this policy.

## 2. Principles
Segregation of duties; least privilege; multisignature approval; documented purpose; budget discipline; independent reconciliation; transparent reporting; legal compliance.

## 3. Account structure
If deployed, separate:
- Issuer account.
- Distribution account.
- Treasury reserve account(s).
- Ecosystem grants account.
- Liquidity reserve account.
- Operational fee account.

Use separate keys and signer policies appropriate to each risk class. Never publish secret keys, recovery phrases or sensitive signer metadata.

## 4. Authorization matrix
| Activity | Proposed approval |
|---|---|
| Routine budgeted grant | Two authorized reviewers plus multisig execution |
| Material treasury transfer | Treasury committee approval and configured multisig threshold |
| New counterparty | Due diligence, sanctions screening where required, contract and approval |
| Emergency action | Narrow emergency procedure, logged and post-reviewed |
| Change to signer set | Formal change request, independent verification and multisig approval |

Exact thresholds and signers must be defined in a separate controlled schedule, not guessed in public documentation.

## 5. Counterparty controls
Perform identity/business verification, beneficial ownership review where appropriate, sanctions screening, contractual review, wallet-address verification and conflict checks. Apply jurisdictional requirements.

## 6. Budget and deployment
Every expenditure requires an approved budget, business purpose, recipient, amount, timing, evidence and accountable owner. Grants must use milestone-based disbursement and outcome reporting. Liquidity deployment requires a separate risk assessment and legal approval.

## 7. Risk management
Assess custody compromise, signer unavailability, concentration, volatility, smart-contract risk, counterparty default, liquidity, operational errors, regulatory changes and chain/network disruption. Maintain contingency and recovery procedures.

## 8. Reconciliation and reporting
Reconcile internal ledger records against independent Stellar ledger data. Quarterly reports should show opening and closing balances, receipts, transfers, grants, fees, material counterparties (subject to legal/privacy limits), valuation methodology and exceptions. Obtain independent review.

## 9. Incident response
Pause discretionary movements where safe and lawful; preserve evidence; notify designated decision-makers; assess customer and regulatory impact; rotate compromised credentials; communicate transparently; conduct root-cause review. Do not improvise unilateral key recovery.

## 10. Approval
This policy becomes operative only after board/company approval, legal review, custody design and signer configuration.