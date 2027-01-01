# AION X — Stellar Testnet Evidence for Full Orbit

**Prepared:** 1 January 2027<br>
**Last independently verified against Stellar Horizon Testnet:** `2026-12-29T18:23:00Z` (12 earlier transactions)<br>
**Network:** Stellar Testnet (`https://horizon-testnet.stellar.org`)<br>
**Purpose:** Judge-facing evidence page for the 24 project-reported payments; only the original 12 are documented as independently Horizon-verified.
**Evidence rule:** A transaction is marked Horizon-verified only after its complete 64-character hash and payment operation record are fetched from `horizon-testnet.stellar.org`. No missing hash or metadata is guessed.

## Summary

The project owner reports **24 successful Stellar Testnet payments**. Only the original **12 / 12** records below have complete hashes and are documented as independently checked against Stellar Horizon Testnet at `2026-12-29T18:23:00Z`. The additional 31 December summaries and the 1 January transaction remain owner-supplied until rechecked:

- **Verified status:** 12 / 12 returned `successful: true`.
- **Previously partial hashes recovered:** Rows `#9` (`71fcafe8…e65b6044`) and `#10` (`706fff46…150036cb`) were recovered directly from the source account's Horizon Testnet transaction history.
- **Total native XLM transferred across the 12 recorded payments:** **3,143.0000000 XLM** (all native XLM `payment` operations, `memo_type: none`, fee charged `0.00001 XLM` / 100 stroops each).
- **Source account for all 12 transactions:** `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL`.
- **Additional 31 December records:** #16–#23 have recovered owner-supplied summaries; #13–#15 still require restoration of their exact original records.
- **Transaction #24:** owner-supplied summary reports a successful 50 XLM payment on 1 January 2027; it has not been independently re-queried from Horizon. See [transaction-specific evidence](docs/evidence/STELLAR-TESTNET-TRANSACTION-EB43E820.md) and the [canonical 24-payment register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md).

## Independently verified transaction records (12 / 12)

| # | Amount | Status (Horizon Testnet) | Ledger | Processed (UTC) | Destination | Seq | Full transaction hash |
|---:|---:|---|---:|---|---|---:|---|
| 1 | 10.0000000 XLM | Verified (`successful: true`) | 6470858 | 2026-12-27 13:25:50 | `GAEZFJ…SAEGCQ` | 27690551805476866 | [cb325c84…88137be](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 2 | 1.0000000 XLM | Verified (`successful: true`) | 6473392 | 2026-12-27 16:57:00 | `GABFQI…LZJNL6` | 27690551805476870 | [95770f22…574a3b](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 3 | 1.0000000 XLM | Verified (`successful: true`) | 6475229 | 2026-12-27 19:30:05 | `GABFQI…LZJNL6` | 27690551805476871 | [f3bce35a…e26c650](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |
| 4 | 10.0000000 XLM | Verified (`successful: true`) | 6475275 | 2026-12-27 19:33:55 | `GABFQI…LZJNL6` | 27690551805476872 | [4c7196c9…f887414](https://horizon-testnet.stellar.org/transactions/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| 5 | 10.0000000 XLM | Verified (`successful: true`) | 6475293 | 2026-12-27 19:35:25 | `GABFQI…LZJNL6` | 27690551805476873 | [cc25fab7…da322b2](https://horizon-testnet.stellar.org/transactions/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |
| 6 | 10.0000000 XLM | Verified (`successful: true`) | 6447384 | 2026-12-26 04:49:40 | `GAEZFJ…SAEGCQ` | 27690551805476865 | [d60b7eb7…09d5099](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |
| 7 | 500.0000000 XLM | Verified (`successful: true`) | 6496019 | 2026-12-29 00:22:36 | `GABFQI…LZJNL6` | 27690551805476877 | [15f44be0…1ffe67b3](https://horizon-testnet.stellar.org/transactions/15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3) |
| 8 | 50.0000000 XLM | Verified (`successful: true`) | 6493679 | 2026-12-28 21:07:36 | `GABFQI…LZJNL6` | 27690551805476875 | [505e08eb…0f72c9d](https://horizon-testnet.stellar.org/transactions/505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d) |
| 9 | 1.0000000 XLM | Verified (`successful: true`) | 6477818 | 2026-12-27 23:05:50 | `GABFQI…LZJNL6` | 27690551805476874 | [71fcafe8…e65b6044](https://horizon-testnet.stellar.org/transactions/71fcafe8f3e409c447e0c951f04c4df9a976c28234dc5dec96fd9968e65b6044) |
| 10 | 1,500.0000000 XLM | Verified (`successful: true`) | 6496095 | 2026-12-29 00:28:56 | `GABFQI…LZJNL6` | 27690551805476879 | [706fff46…150036cb](https://horizon-testnet.stellar.org/transactions/706fff4648579c8e31427014b2d79d21904dc0443e5f6b877215b35f150036cb) |
| 11 | 1,000.0000000 XLM | Verified (`successful: true`) | 6506900 | 2026-12-29 15:29:21 | `GABFQI…LZJNL6` | 27690551805476880 | [bf268992…a3ce3d3](https://horizon-testnet.stellar.org/transactions/bf2689922fccede7a1c39e73a36f6af434b6ed73b20d94e84119ca8e8a3ce3d3) |
| 12 | 50.0000000 XLM | Verified (`successful: true`) | 6506927 | 2026-12-29 15:31:36 | `GABFQI…LZJNL6` | 27690551805476881 | [51f7234b…769bd296](https://horizon-testnet.stellar.org/transactions/51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296) |

**Full destination public keys observed on Horizon:**
- `GAEZFJEZKUGCDRQWXIZGZ4FMLCSYQ2CQDCNDRSH2KBE34X4HHUSAEGCQ` (rows `#1`, `#6`)
- `GABFQIK63R2NETJM7T673EAMZN4RJLLGP3OFUEJU5SZVTGWUKULZJNL6` (rows `#2`–`#5`, `#7`–`#12`)

**Full recovered hashes for rows `#9` and `#10`:**
- Row `#9`: `71fcafe8f3e409c447e0c951f04c4df9a976c28234dc5dec96fd9968e65b6044` (max fee `17136` stroops, fee charged `100` stroops)
- Row `#10`: `706fff4648579c8e31427014b2d79d21904dc0443e5f6b877215b35f150036cb` (max fee `10000` stroops, fee charged `100` stroops)

See [docs/evidence/INCOMPLETE-TRANSACTION-09-10.md](docs/evidence/INCOMPLETE-TRANSACTION-09-10.md) for the recovery record.

## Live endpoint verification (2026-12-29T18:22Z)

- API health endpoint `https://aion-x-api-knbr.onrender.com/v1/health` → **HTTP 200** `{"status":"ok","service":"aion-x-api"}`
- Demo service `https://aion-x-demo.onrender.com/` → **HTTP 200** (`AION X — Agent Payment Guard`)
- Full Orbit integration demo `https://aion-x-full-orbit.onrender.com/` → **HTTP 200** (`AION X — Agent Payment Guard`)

Note: HTTP 200 confirms the hosted services respond; it does not prove every end-to-end workflow or database migration is deployed and verified on Render.

## What these records prove — and do not prove

The 12 records above independently confirm **12 successful native XLM payments on Stellar Testnet** totalling **3,143.0000000 XLM**. The project owner reports 24 payments overall; see the [canonical payment register](docs/evidence/AION-X-23-TESTNET-PAYMENTS-REGISTER.md) for later owner-supplied summaries and outstanding record recovery. The later records are not represented as independently verified.

They do **not**, by themselves, prove that the AION X agent runtime initiated each transfer or that the full governed workflow was executed end-to-end. Do not infer that a payment passed AION X policy evaluation, distinct human approval, wallet-owner signing and internal reconciliation unless separate application-level evidence links the exact agent ID, intent ID, approval record, transaction hash and reconciliation record.

They do not establish Mainnet settlement, production readiness, an independent security audit, certification or regulatory approval.

## Judge verification procedure

1. Open each transaction-specific Stellar Horizon link above (and append `/operations` to verify the payment asset, amount and destination).
2. Confirm the network is Stellar Testnet.
3. Confirm the transaction hash, `successful: true`, ledger and UTC timestamp.
4. Record any discrepancy rather than silently altering the table.

## Canonical transaction evidence index

See [docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md) for the aligned index and detailed transaction notes.
