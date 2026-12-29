# AION X — Stellar Testnet Evidence for Full Orbit

**Prepared:** 29 December 2026  
**Network:** Stellar Testnet  
**Purpose:** Judge-facing index of the payment transactions reported for AION X.  
**Evidence rule:** A hash is independently verifiable only when the complete 64-character transaction hash is supplied and its public explorer record is checked. Owner-reported records are labelled as such. No missing hash or metadata is guessed.

## Summary

The project owner reports **10 successful Stellar Testnet payments**. The repository records below contain six complete transaction hashes in the earlier evidence index, plus three further complete hashes recovered from project records. One further transaction is reported, but its complete hash is not present in the material available for this update.

Accordingly, the project may state that **10 successful payments are owner-reported**, while only **nine complete hashes are currently recorded in this document**. Do not describe all ten as independently verified until the tenth complete hash and all explorer results are checked.

## Complete transaction hashes currently recorded

| # | Amount | Status in project record | Ledger | Processed (UTC) | Full transaction hash |
|---:|---:|---|---:|---|---|
| 1 | 10 XLM | Successful | 6470858 | 2026-12-27 13:25:50 | [cb325c84…88137be](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 2 | 1 XLM | Successful | 6473392 | 2026-12-27 16:57:00 | [95770f22…574a3b](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 3 | 1 XLM | Successful; owner-reported | 6475229 | 2026-12-27 19:30:05 | [f3bce35a…e26c650](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |
| 4 | 10 XLM | Successful; owner-reported | 6475275 | 2026-12-27 19:33:55 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| 5 | Not recorded | Successful; owner-reported | 6475293 | 2026-12-27 19:35:25 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| 6 | 10 XLM | Successful; owner-reported | 6447384 | 2026-12-26 04:49:40 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |
| 7 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | [15f44be0…1ffe67b3](https://horizon-testnet.stellar.org/transactions/15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3) |
| 8 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | [505e08eb…0f72c9d](https://horizon-testnet.stellar.org/transactions/505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d) |
| 9 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | Partial hash: `71fcafe…b604` (full hash required) |
| 10 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | Partial hash: `706fff4648579c8e31427014b2d79d21904dc044…` (full hash required) |

**Important correction:** Row 9 above is a partial hash only, not a transaction-specific explorer link. The full hash must be recovered before this row can be independently checked. It is therefore not counted among the nine complete hashes.

## Remaining incomplete hash records

The owner reports ten successful payments in total. Rows 9 and 10 have only partial hashes in the records retrieved for this update. Recover both complete 64-character hashes and add transaction-specific Horizon links before claiming ten individually verifiable transactions.

## What these records prove — and do not prove

These are Stellar Testnet payment records. They can demonstrate successful Testnet transfers when their explorer records confirm the transaction status, asset, amount and ledger.

They do **not**, by themselves, prove that the AION X agent runtime initiated the transfer or that the full governed workflow was executed end-to-end. Do not infer that a payment passed AION X policy evaluation, distinct human approval, wallet-owner signing and internal reconciliation unless there is separate application-level evidence for that exact flow.

They do not establish Mainnet settlement, production readiness, an independent security audit, certification or regulatory approval.

## Judge verification procedure

1. Open each transaction-specific Stellar Horizon link.
2. Confirm the network is Stellar Testnet.
3. Confirm the transaction hash, successful status and ledger.
4. Check the operation details for the actual asset and amount.
5. Record any discrepancy rather than silently correcting the table.
6. Treat rows labelled owner-reported as unverified until the explorer record is checked.

## Canonical transaction evidence index

See [docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md) for the earlier six-transaction index and its detailed notes.
