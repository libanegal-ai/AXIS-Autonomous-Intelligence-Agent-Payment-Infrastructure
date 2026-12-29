# AION X — Stellar Testnet Evidence for Full Orbit

**Prepared:** 29 December 2026  
**Network:** Stellar Testnet  
**Purpose:** Judge-facing index of the payment transactions reported for AION X.  
**Evidence rule:** A hash is independently verifiable only when the complete 64-character transaction hash is supplied and its public explorer record is checked. Owner-reported records are labelled as such. No missing hash or metadata is guessed.

## Summary

The project owner reports **12 successful Stellar Testnet payments**. The repository records below contain **ten complete transaction hashes** supplied in project records. Two further reported payments are represented only by partial hashes in the conversation records available for this update.

Accordingly, the project may state that **12 successful payments are owner-reported**, while **ten complete hashes are currently recorded in this document**. Do not describe all twelve as independently verified until all explorer records are checked and the two missing complete hashes are recovered.

## Complete transaction hashes currently recorded

| # | Amount | Status in project record | Ledger | Processed (UTC) | Full transaction hash |
|---:|---:|---|---:|---|---|
| 1 | 10 XLM | Successful | 6470858 | 2026-12-27 13:25:50 | [cb325c84…88137be](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 2 | 1 XLM | Successful | 6473392 | 2026-12-27 16:57:00 | [95770f22…574a3b](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 3 | 1 XLM | Successful; owner-reported | 6475229 | 2026-12-27 19:30:05 | [f3bce35a…e26c650](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |
| 4 | 10 XLM | Successful; owner-reported | 6475275 | 2026-12-27 19:33:55 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| 5 | Not recorded | Successful; owner-reported | 6475293 | 2026-12-27 19:35:25 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| 6 | 10 XLM | Successful; owner-reported | 6447384 | 2026-12-26 04:49:40 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |
| 7 | Not recorded | Successful; owner-reported | 6496019 | Not recorded | [15f44be0…1ffe67b3](https://horizon-testnet.stellar.org/transactions/15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3) |
| 8 | Not recorded | Successful; owner-reported | 6493679 | Not recorded | [505e08eb…0f72c9d](https://horizon-testnet.stellar.org/transactions/505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d) |
| 9 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | Partial hash: `71fcafe…b604` (full hash required) |
| 10 | Not recorded | Successful; owner-reported | Not recorded | Not recorded | Partial hash: `706fff4648579c8e31427014b2d79d21904dc044…` (full hash required) |
| 11 | Not recorded | Successful; owner-reported | 6506900 | 2026-12-29 15:29:21 | [bf268992…a3ce3d3](https://horizon-testnet.stellar.org/transactions/bf2689922fccede7a1c39e73a36f6af434b6ed73b20d94e84119ca8e8a3ce3d3) |
| 12 | Not recorded | Successful; owner-reported | 6506927 | 2026-12-29 15:31:36 | [51f7234b…769bd296](https://horizon-testnet.stellar.org/transactions/51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296) |

**Transaction #11 additional metadata:** Source account: `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL`; sequence number: `27690551805476880`; transaction size: 216 bytes; max fee: 0.0001 XLM; fee charged: 0.00001 XLM; precondition valid before 2026-12-29 15:32:12 UTC. The payment amount was not included in the supplied transaction summary and is therefore marked “Not recorded”.

**Transaction #12 additional metadata:** Source account: `GAVZAL…JAUQFL`; sequence number: `27690551805476881`; transaction size: 216 bytes; max fee: 0.001 XLM; fee charged: 0.00001 XLM; precondition valid before 2026-12-29 15:34:28 UTC. The payment amount was not included in the supplied transaction summary and is therefore marked “Not recorded”.

**Important:** Rows 9 and 10 contain partial hashes only, not transaction-specific explorer links. They are not counted among the ten complete hashes. Transactions #11 and #12 have complete hashes supplied by the owner, but their explorer records should still be checked independently.

## Remaining incomplete hash records

The owner reports twelve successful payments in total. Rows 9 and 10 have only partial hashes in the records retrieved for this update. Recover both complete 64-character hashes and add transaction-specific Horizon links before claiming twelve individually verifiable transactions.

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
