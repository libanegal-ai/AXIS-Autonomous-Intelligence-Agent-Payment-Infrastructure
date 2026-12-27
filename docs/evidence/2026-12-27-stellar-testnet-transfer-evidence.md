# AION X — Stellar Testnet Transfer Evidence

**Evidence date:** 27 December 2026  
**Network:** Stellar Testnet  
**Evidence status:** Transaction details and balance figures supplied by the project owner; statuses are recorded as reported/shown in the supplied explorer records, not independently attested by AION X.

## Reported 10,000 XLM Testnet allocation

The project owner reports a Testnet starting allocation of **10,000 XLM**, with **9,927 XLM remaining** after successful transfers. The arithmetic difference is **73 XLM reported as sent** (10,000 − 9,927 = 73 XLM).

The 73 XLM figure is an owner-reported aggregate derived from the stated starting and remaining balances. It is not a transaction-by-transaction reconciliation in this document. Only the individual transactions listed below have transaction hashes and details recorded here; the other transfer records needed to reconcile the full 73 XLM have not yet been supplied.

## Individually documented successful transfers

The project owner confirms three separate successful Testnet transfers: **1 XLM, 10 XLM and 10 XLM**. Their documented subtotal is **21 XLM**. These transfers should not be represented as proof that the complete AION X governed-payment workflow was used unless linked intent, policy, approval, signing, reservation and reconciliation records are also retained.

## Transfer 1

| Field | Value |
|---|---|
| Transaction hash | `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650` |
| Amount | 1 XLM |
| Status | Successful (owner supplied) |
| Ledger | 6475229 |
| Processed | 2026-12-27 19:30:05 UTC |
| Source account | `GAVZAL…JAUQFL` |
| Destination | `GABF…JNL6` |
| Fee charged | 0.00001 XLM |
| Explorer | [Stellar Expert transaction](https://stellar.expert/explorer/testnet/tx/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |

## Transfer 2

| Field | Value |
|---|---|
| Transaction hash | `4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414` |
| Amount | 10 XLM |
| Status | Successful (owner supplied) |
| Ledger | 6475275 |
| Processed | 2026-12-27 19:33:55 UTC |
| Source account | `GAVZAL…JAUQFL` |
| Destination | `GABFQIK63R2NETJM7T673EAMZN4RJLLGP3OFUEJU5SZVTGWUKULZJNL6` |
| Sequence number | `27690551805476872` |
| Fee charged | 0.00001 XLM |
| Explorer | [Stellar Expert transaction](https://stellar.expert/explorer/testnet/tx/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| Ledger explorer | [Ledger 6475275](https://stellar.expert/explorer/testnet/ledger/6475275) |

## Transfer 3

| Field | Value |
|---|---|
| Transaction hash | `cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2` |
| Amount | 10 XLM (confirmed by project owner) |
| Status | Successful (as shown in supplied Stellar Expert record) |
| Ledger | 6475293 |
| Processed | 2026-12-27 19:35:25 UTC |
| Source account | `GAVZAL…JAUQFL` |
| Sequence number | `27690551805476873` |
| Fee charged | 0.00001 XLM |
| Max fee | 0.000898 XLM |
| Transaction size | 216 bytes |
| Preconditions | Valid before 2026-12-27 19:38:20 (as shown in supplied record) |
| Explorer | [Stellar Expert transaction](https://stellar.expert/explorer/testnet/tx/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| Ledger explorer | [Ledger 6475293](https://stellar.expert/explorer/testnet/ledger/6475293) |

## Evidence summary

- Owner-reported initial Testnet allocation: **10,000 XLM**
- Owner-reported remaining Testnet balance: **9,927 XLM**
- Owner-reported aggregate sent, calculated from those figures: **73 XLM**
- Number of individually documented successful transfers in this file: **3**
- Individually documented amounts: **1 XLM + 10 XLM + 10 XLM = 21 XLM**
- Remaining **52 XLM** of the reported aggregate is not itemised by transaction hash in this evidence file.
- Fees recorded for the three individually documented transactions: **0.00003 XLM total**. These fees are not a full fee reconciliation for all reported transfers.

## Evidence limitations

- The 10,000 XLM starting allocation and 9,927 XLM remaining balance are owner-reported figures, not independently verified account-balance snapshots in this document.
- The owner reports the remaining portion was sent successfully; the aggregate difference is 73 XLM, but the additional transaction hashes, amounts, timestamps and explorer records are not yet itemised here.
- The three detailed transaction records preserve the identifiers and details supplied by the project owner.
- These are Stellar Testnet transfer records. They do **not**, by themselves, prove that the transfers were initiated through AION X's governed payment flow.
- This evidence does not establish completion of policy validation, two distinct human approvals, AION X pre-broadcast hash reservation, wallet-signature integrity checks, API reconciliation, or end-to-end Horizon receipt verification.
- No production payment, mainnet transfer, certification, or independent security review is claimed.

## Evidence required for a governed-payment demonstration

For a complete AION X demonstration, retain linked evidence for: payment intent and policy decision; two distinct human approvals; wallet-linked signer and signed transaction; reserved transaction hash; matching Stellar Testnet transaction hash; Horizon confirmation; and AION X reconciliation/receipt.
