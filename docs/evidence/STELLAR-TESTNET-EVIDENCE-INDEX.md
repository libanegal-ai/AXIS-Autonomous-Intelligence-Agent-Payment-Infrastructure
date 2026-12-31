# AION X — Stellar Testnet Transaction Evidence Index

**Prepared:** 28 December 2026  
**Index updated:** 31 December 2026  
**Last independent Horizon verification of the original 12 records:** `2026-12-29T18:23:00Z`  
**Network:** Stellar Testnet  
**Purpose:** Reconciled public index of 23 owner-reported payments, including 12 earlier Horizon-verified transactions and nine additional hashes awaiting recheck.  
**Canonical consolidated table:** [AION-X-TESTNET-EVIDENCE.md](../../AION-X-TESTNET-EVIDENCE.md)

## Reported payment total — reconciliation status

The project owner reports **23 successful payments** in total as of 31 December 2026. This is a founder-reported aggregate, not a claim that all 23 transaction hashes have been independently verified.

This index currently identifies **21 distinct transaction hashes**:
- **12** earlier transactions independently verified against Horizon at the timestamp recorded below.
- **9** additional 31 December records (#13–#21) supplied by the project owner; their Horizon transaction and operation-level recheck remains pending.
- **2** payments in the reported total are not yet matched to distinct transaction hashes in this index. They are not fabricated or duplicated to force the count to 23.

Update this reconciliation only when the two missing unique hashes are located and their transaction details are checked. A successful transaction lookup is not sufficient by itself to verify payment amount and destination; inspect the operations endpoint as well.

## Previously verified transaction records (12 / 12)

The 12 entries below were independently verified in the earlier Horizon check. Records #13–#21 are separately labelled owner-reported until their operations are rechecked. The repeated hash for the previously indexed transaction #11 is not counted as a new transaction.

All 12 transactions below returned `successful: true` from `https://horizon-testnet.stellar.org/transactions/<hash>` and native XLM `payment` records from `/operations` when checked at `2026-12-29T18:23:00Z`. Total native XLM transferred: **3,143.0000000 XLM**.

| # | Amount | Status | Ledger | Processed (UTC) | Transaction hash |
|---:|---:|---|---:|---|---|
| 1 | 10.0000000 XLM | Verified (`successful: true`) | 6470858 | 2026-12-27 13:25:50 | [cb325c84…88137be](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 2 | 1.0000000 XLM | Verified (`successful: true`) | 6473392 | 2026-12-27 16:57:00 | [95770f22…574a3b](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 3 | 1.0000000 XLM | Verified (`successful: true`) | 6475229 | 2026-12-27 19:30:05 | [f3bce35a…e26c650](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |
| 4 | 10.0000000 XLM | Verified (`successful: true`) | 6475275 | 2026-12-27 19:33:55 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| 5 | 10.0000000 XLM | Verified (`successful: true`) | 6475293 | 2026-12-27 19:35:25 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| 6 | 10.0000000 XLM | Verified (`successful: true`) | 6447384 | 2026-12-26 04:49:40 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |
| 7 | 500.0000000 XLM | Verified (`successful: true`) | 6496019 | 2026-12-29 00:22:36 | [15f44be0…1ffe67b3](https://horizon-testnet.stellar.org/transactions/15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3) |
| 8 | 50.0000000 XLM | Verified (`successful: true`) | 6493679 | 2026-12-28 21:07:36 | [505e08eb…0f72c9d](https://horizon-testnet.stellar.org/transactions/505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d) |
| 9 | 1.0000000 XLM | Verified (`successful: true`) | 6477818 | 2026-12-27 23:05:50 | [71fcafe8…e65b6044](https://horizon-testnet.stellar.org/transactions/71fcafe8f3e409c447e0c951f04c4df9a976c28234dc5dec96fd9968e65b6044) |
| 10 | 1,500.0000000 XLM | Verified (`successful: true`) | 6496095 | 2026-12-29 00:28:56 | [706fff46…150036cb](https://horizon-testnet.stellar.org/transactions/706fff4648579c8e31427014b2d79d21904dc0443e5f6b877215b35f150036cb) |
| 11 | 1,000.0000000 XLM | Verified (`successful: true`) | 6506900 | 2026-12-29 15:29:21 | [bf268992…a3ce3d3](https://horizon-testnet.stellar.org/transactions/bf2689922fccede7a1c39e73a36f6af434b6ed73b20d94e84119ca8e8a3ce3d3) |
| 12 | 50.0000000 XLM | Verified (`successful: true`) | 6506927 | 2026-12-29 15:31:36 | [51f7234b…769bd296](https://horizon-testnet.stellar.org/transactions/51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296) |

| 13 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542362 | 2026-12-31 16:44:32 | [f3aecb26…c76d99c](https://stellar.expert/explorer/testnet/tx/f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c) |
| 14 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542339 | 2026-12-31 16:42:37 | [0aa8c8d1…f4aede25](https://stellar.expert/explorer/testnet/tx/0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25) |
| 15 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542317 | 2026-12-31 16:40:47 | [0301a746…f899888bc](https://stellar.expert/explorer/testnet/tx/0301a7466a328a002745691bfb8cbf6e1b5ed66ee2b71f535dd1565f899888bc) |
| 16 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542288 | 2026-12-31 16:38:22 | [44174d6f…e221b3d2](https://stellar.expert/explorer/testnet/tx/44174d6f383d2f1bc75aa80f90161fbecad4d442498b1b3b8e915258e221b3d2) |
| 17 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542240 | 2026-12-31 16:34:22 | [d3bae431…9e06ed2b](https://stellar.expert/explorer/testnet/tx/d3bae43168ba9f94b9e49712e5ad588492cbe943f8ee1bd97790b36b9e06ed2b) |
| 18 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542179 | 2026-12-31 16:29:17 | [8702a155…c2d34eec](https://stellar.expert/explorer/testnet/tx/8702a155cee8b4b87262510b016610a2691df2c86ffca5e4296ede30c2d34eec) |
| 19 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542134 | 2026-12-31 16:25:32 | [4ae75316…68a84fdb](https://stellar.expert/explorer/testnet/tx/4ae75316c2aa07b61c21db88a98f4b954f903de743b37ec3ed4d506068a84fdb) |
| 20 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542080 | 2026-12-31 16:21:02 | [2dbc0b96…afe848a2](https://stellar.expert/explorer/testnet/tx/2dbc0b96468cf58f8adf4dc7d58d2b30e38a298d93f6631ffabc6ec7afe848a2) |
| 21 | Not stated in supplied record | Reported successful; Horizon recheck pending | 6542106 | 2026-12-31 16:23:12 | [38d5ef54…f80e7b8b](https://stellar.expert/explorer/testnet/tx/38d5ef54a119650db6b870f2748da93cf94bc882fa7dd3486542c7fef80e7b8b) |

- Transaction #14: [STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md](STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md)
- Transaction #15: [STELLAR-TESTNET-TRANSACTION-0301A746.md](STELLAR-TESTNET-TRANSACTION-0301A746.md)
- Transaction #16: [STELLAR-TESTNET-TRANSACTION-44174D6F.md](STELLAR-TESTNET-TRANSACTION-44174D6F.md)
- Transaction #17: [STELLAR-TESTNET-TRANSACTION-D3BAE431.md](STELLAR-TESTNET-TRANSACTION-D3BAE431.md)
- Transaction #18: [STELLAR-TESTNET-TRANSACTION-8702A155.md](STELLAR-TESTNET-TRANSACTION-8702A155.md)
- Transaction #19: [STELLAR-TESTNET-TRANSACTION-4AE75316.md](STELLAR-TESTNET-TRANSACTION-4AE75316.md)
- Transaction #20: [STELLAR-TESTNET-TRANSACTION-2DBC0B96.md](STELLAR-TESTNET-TRANSACTION-2DBC0B96.md)
- Transaction #21: [STELLAR-TESTNET-TRANSACTION-38D5EF54.md](STELLAR-TESTNET-TRANSACTION-38D5EF54.md)

## Detailed references for earlier records

- New 31 December transaction (#13): [STELLAR-TESTNET-TRANSACTION-F3AECB26.md](STELLAR-TESTNET-TRANSACTION-F3AECB26.md)
- Detailed 1 XLM record (`#2`): [STELLAR-TESTNET-TRANSACTION-95770F22.md](STELLAR-TESTNET-TRANSACTION-95770F22.md)
- Recovered full hashes and metadata for `#9` and `#10`: [INCOMPLETE-TRANSACTION-09-10.md](INCOMPLETE-TRANSACTION-09-10.md)
- All 12 originally verified transactions originate from `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL` with fee charged `100` stroops (`0.00001 XLM`) and `memo_type: none`.
- The newly supplied hashes `bf2689922fccede7a1c39e73a36f6af434b6ed73b20d94e84119ca8e8a3ce3d3`, `51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296`, and `15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3` duplicate transactions #11, #12, and #7 respectively, so they are not counted again. Their supplied summaries list max fee values that differ from the earlier index; fee charged remains `0.00001 XLM`. Reconcile metadata against Horizon before changing the canonical verified record.

## Evidence boundaries

- All entries are Stellar **Testnet** evidence, not mainnet value or proof of real-world commercial settlement.
- Successful wallet transfers do not by themselves demonstrate that the AION X application or an AI agent originated the payment.
- They do not prove the full policy → human approval → wallet-owner signing → settlement verification workflow.
- Do not claim production readiness, independent security approval, certification or regulatory authorization from these records.
