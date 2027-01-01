# AION X — Stellar Testnet Transaction Evidence Index

**Prepared:** 28 December 2026<br>
**Index updated:** 1 January 2027<br>
**Last independent Horizon verification of the original 12 records:** `2026-12-29T18:23:00Z`<br>
**Network:** Stellar Testnet<br>
**Purpose:** Public index of 24 project-reported payments, with 12 earlier Horizon-verified transactions and later owner-supplied summaries clearly separated.
**Canonical consolidated table:** [AION-X-TESTNET-EVIDENCE.md](../../AION-X-TESTNET-EVIDENCE.md)

## Reported payment total — evidence status

The project owner reports **24 successful payments** in total: 12 earlier records, 11 additional records from 31 December 2026, and one record supplied on 1 January 2027. This is an owner-reported aggregate, not a claim that all 24 transactions have been independently verified.

The [payment register](AION-X-23-TESTNET-PAYMENTS-REGISTER.md) is canonical for numbering and recovery status:
- **12** earlier transactions are documented as independently verified against Horizon at the timestamp recorded below.
- **#13–#15** still need their exact original source summaries and hashes restored.
- **#16–#23** are recovered owner-supplied summaries awaiting fresh Horizon transaction and operation checks.
- **#24** is an owner-supplied summary reporting 50 XLM, also awaiting fresh Horizon checks.

Some older transaction-summary pages in this repository draft use numbering that conflicts with the canonical register. Exact matching hashes are mapped below; unmatched candidate summaries are explicitly not counted or assigned to #13–#15.

## Previously verified transaction records (12 / 12)

The 12 entries below were independently verified in the earlier Horizon check. Later owner-supplied records are documented separately in the canonical register and are not included in this verified table. The repeated hash for the previously indexed transaction #11 is not counted as a new transaction.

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

## Additional project-reported records 13–24

| Records | Count | Status |
|---|---:|---|
| #13–#15 | 3 | Original source summaries and exact hashes still need restoration |
| #16–#23 | 8 | Recovered owner-supplied summaries; fresh Horizon transaction and operation checks pending |
| #24 | 1 | Owner-supplied 50 XLM summary; fresh Horizon transaction and operation checks pending |

See the [canonical payment register](AION-X-23-TESTNET-PAYMENTS-REGISTER.md) for the recovered hashes, metadata, Horizon links and transaction #24 details.

### Older transaction-summary pages requiring reconciliation

The following pages contain hashes that match canonical register entries, but their prior page numbering differed. They are linked here using the canonical register numbers:

- [#16 — 8702a155](STELLAR-TESTNET-TRANSACTION-8702A155.md)
- [#18 — d3bae431](STELLAR-TESTNET-TRANSACTION-D3BAE431.md)
- [#20 — 44174d6f](STELLAR-TESTNET-TRANSACTION-44174D6F.md)
- [#21 — 0301a746](STELLAR-TESTNET-TRANSACTION-0301A746.md)
- [#22 — 0aa8c8d1](STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md)
- [#23 — f3aecb26](STELLAR-TESTNET-TRANSACTION-F3AECB26.md)

These three owner-supplied summaries have not been matched to the canonical register and are **not counted separately or assigned to #13–#15**:

- [Unmatched candidate — 4ae75316](STELLAR-TESTNET-TRANSACTION-4AE75316.md)
- [Unmatched candidate — 2dbc0b96](STELLAR-TESTNET-TRANSACTION-2DBC0B96.md)
- [Unmatched candidate — 38d5ef54](STELLAR-TESTNET-TRANSACTION-38D5EF54.md)

## Detailed transaction references

- New 1 January transaction (#24): [STELLAR-TESTNET-TRANSACTION-EB43E820.md](STELLAR-TESTNET-TRANSACTION-EB43E820.md)
- Canonical records #16–#24: [payment register](AION-X-23-TESTNET-PAYMENTS-REGISTER.md)
- Detailed 1 XLM record (`#2`): [STELLAR-TESTNET-TRANSACTION-95770F22.md](STELLAR-TESTNET-TRANSACTION-95770F22.md)
- Recovered full hashes and metadata for `#9` and `#10`: [INCOMPLETE-TRANSACTION-09-10.md](INCOMPLETE-TRANSACTION-09-10.md)
- All 12 originally verified transactions originate from `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL` with fee charged `100` stroops (`0.00001 XLM`) and `memo_type: none`.
- The newly supplied hashes `bf2689922fccede7a1c39e73a36f6af434b6ed73b20d94e84119ca8e8a3ce3d3`, `51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296`, and `15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3` duplicate transactions #11, #12, and #7 respectively, so they are not counted again. Their supplied summaries list max fee values that differ from the earlier index; fee charged remains `0.00001 XLM`. Reconcile metadata against Horizon before changing the canonical verified record.

## Evidence boundaries

- All entries are Stellar **Testnet** evidence, not mainnet value or proof of real-world commercial settlement.
- Successful wallet transfers do not by themselves demonstrate that the AION X application or an AI agent originated the payment.
- They do not prove the full policy → human approval → wallet-owner signing → settlement verification workflow.
- Do not claim production readiness, independent security approval, certification or regulatory authorization from these records.
