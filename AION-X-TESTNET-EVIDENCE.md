# AION X — Stellar Testnet Evidence for Full Orbit

**Prepared:** 31 December 2026  
**Last independently verified against Stellar Horizon Testnet:** `2026-12-29T18:23:00Z`  
**Network:** Stellar Testnet (`https://horizon-testnet.stellar.org`)  
**Purpose:** Judge-facing index of the twenty-three reported Stellar Testnet transactions (twelve independently Horizon-verified; eleven owner-reported, pending re-check) for AION X.  
**Evidence rule:** A transaction is marked Horizon-verified only after its complete 64-character hash and payment operation record are fetched from `horizon-testnet.stellar.org`. No missing hash or metadata is guessed.

## Summary

There are **23 reported Stellar Testnet transactions** with complete 64-character transaction hashes. **12 / 23** were independently checked against Stellar Horizon Testnet at `2026-12-29T18:23:00Z`; transactions #13–#23 are transcribed from owner-supplied metadata and awaits a fresh Horizon check:

- **Independent Horizon verification:** 12 / 12 earlier records returned `successful: true` at the stated verification time.
- **New records (#13–#23):** owner-reported successful; #13 is ledger 6542080 and #14 is ledger 6542106, both awaiting Horizon re-check.
- **Previously partial hashes recovered:** Rows `#9` (`71fcafe8…e65b6044`) and `#10` (`706fff46…150036cb`) were recovered directly from the source account's Horizon Testnet transaction history.
- **Total native XLM transferred across the 12 recorded payments:** **3,143.0000000 XLM** (all native XLM `payment` operations, `memo_type: none`, fee charged `0.00001 XLM` / 100 stroops each).
- **Source account for all 12 transactions:** `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL`.

## Transaction records (12 independently verified + 11 owner-reported)

The following first twelve rows are independently Horizon-verified. Rows #13–#23 are owner-reported and must not be counted as independently verified until the live Horizon lookup is completed.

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

| 13 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542080 | 2026-12-31 16:21:02 | `GAVZAL…JAUQFL` | 27690551805476882 | [2dbc0b96…afe848a2](https://horizon-testnet.stellar.org/transactions/2dbc0b96468cf58f8adf4dc7d58d2b30e38a298d93f6631ffabc6ec7afe848a2) |
| 14 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542106 | 2026-12-31 16:23:12 | `GAVZAL…JAUQFL` | 27690551805476883 | [38d5ef54…80e7b8b](https://horizon-testnet.stellar.org/transactions/38d5ef54a119650db6b870f2748da93cf94bc882fa7dd3486542c7fef80e7b8b) |
| 15 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542134 | 2026-12-31 16:25:32 | `GAVZAL…JAUQFL` | 27690551805476884 | [4ae75316…068a84fdb](https://horizon-testnet.stellar.org/transactions/4ae75316c2aa07b61c21db88a98f4b954f903de743b37ec3ed4d506068a84fdb) |
| 16 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542179 | 2026-12-31 16:29:17 | `GAVZAL…JAUQFL` | 27690551805476885 | [8702a155…2d34eec](https://horizon-testnet.stellar.org/transactions/8702a155cee8b4b87262510b016610a2691df2c86ffca5e4296ede30c2d34eec) |
| 17 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542217 | 2026-12-31 16:32:27 | `GAVZAL…JAUQFL` | 27690551805476886 | [c0ddaf2e…85ca9173](https://horizon-testnet.stellar.org/transactions/c0ddaf2e4056c6608ba3d694fcf986616d2372d73914189257b5f9f985ca9173) |
| 18 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542240 | 2026-12-31 16:34:22 | `GAVZAL…JAUQFL` | 27690551805476887 | [d3bae431…9e06ed2b](https://horizon-testnet.stellar.org/transactions/d3bae43168ba9f94b9e49712e5ad588492cbe943f8ee1bd97790b36b9e06ed2b) |
| 19 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542268 | 2026-12-31 16:36:42 | `GAVZAL…JAUQFL` | 27690551805476888 | [ba2235ef…de291d12](https://horizon-testnet.stellar.org/transactions/ba2235effd826be3baff6e5aebb8acc41466e49d2e911bbe658fd948de291d12) |
| 20 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542288 | 2026-12-31 16:38:22 | `GAVZAL…JAUQFL` | 27690551805476889 | [44174d6f…e221b3d2](https://horizon-testnet.stellar.org/transactions/44174d6f383d2f1bc75aa80f90161fbecad4d442498b1b3b8e915258e221b3d2) |
| 21 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542317 | 2026-12-31 16:40:47 | `GAVZAL…JAUQFL` | 27690551805476890 | [0301a746…99888bc](https://horizon-testnet.stellar.org/transactions/0301a7466a328a002745691bfb8cbf6e1b5ed66ee2b71f535dd1565f899888bc) |
| 22 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542339 | 2026-12-31 16:42:37 | `GAVZAL…JAUQFL` | 27690551805476891 | [0aa8c8d1…f4aede25](https://horizon-testnet.stellar.org/transactions/0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25) |
| 23 | Not supplied | Owner-reported successful; Horizon re-check pending | 6542362 | 2026-12-31 16:44:32 | `GAVZAL…JAUQFL` | 27690551805476892 | [f3aecb26…7c76d99c](https://horizon-testnet.stellar.org/transactions/f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c) |

**Full destination public keys observed on Horizon:**
- `GAEZFJEZKUGCDRQWXIZGZ4FMLCSYQ2CQDCNDRSH2KBE34X4HHUSAEGCQ` (rows `#1`, `#6`)
- `GABFQIK63R2NETJM7T673EAMZN4RJLLGP3OFUEJU5SZVTGWUKULZJNL6` (rows `#2`–`#5`, `#7`–`#12`)

**Full recovered hashes for rows `#9` and `#10`:**
- Row `#9`: `71fcafe8f3e409c447e0c951f04c4df9a976c28234dc5dec96fd9968e65b6044` (max fee `17136` stroops, fee charged `100` stroops)
- Row `#10`: `706fff4648579c8e31427014b2d79d21904dc0443e5f6b877215b35f150036cb` (max fee `10000` stroops, fee charged `100` stroops)

See [docs/evidence/INCOMPLETE-TRANSACTION-09-10.md](docs/evidence/INCOMPLETE-TRANSACTION-09-10.md) for the recovery record and [docs/evidence/STELLAR-TESTNET-TRANSACTION-2DBC0B96.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-2DBC0B96.md) [docs/evidence/STELLAR-TESTNET-TRANSACTION-38D5EF54.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-38D5EF54.md) and [docs/evidence/STELLAR-TESTNET-TRANSACTION-4AE75316.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-4AE75316.md) and [docs/evidence/STELLAR-TESTNET-TRANSACTION-8702A155.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-8702A155.md) for the new owner-reported transactions.

### Transaction #15 — 4AE75316

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542134
- Processed: 2026-12-31 16:25:32 UTC
- Source: `GAVZAL…JAUQFL` (abbreviated)
- Sequence: `27690551805476884`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:28:24 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`4ae75316c2aa07b61c21db88a98f4b954f903de743b37ec3ed4d506068a84fdb`](https://horizon-testnet.stellar.org/transactions/4ae75316c2aa07b61c21db88a98f4b954f903de743b37ec3ed4d506068a84fdb)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-4AE75316.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-4AE75316.md)

### Transaction #18 — D3BAE431

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542240
- Processed: 2026-12-31 16:34:22 UTC
- Source: `GAVZAL…JAUQFL` (full account: [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL))
- Sequence: `27690551805476887`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:37:13 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`d3bae43168ba9f94b9e49712e5ad588492cbe943f8ee1bd97790b36b9e06ed2b`](https://horizon-testnet.stellar.org/transactions/d3bae43168ba9f94b9e49712e5ad588492cbe943f8ee1bd97790b36b9e06ed2b)
- Stellar Expert: [Transaction #18](https://stellar.expert/explorer/testnet/tx/d3bae43168ba9f94b9e49712e5ad588492cbe943f8ee1bd97790b36b9e06ed2b)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-D3BAE431.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-D3BAE431.md)

### Transaction #19 — BA2235EF

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542268
- Processed: 2026-12-31 16:36:42 UTC
- Source: `GAVZAL…JAUQFL` (full account: [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL))
- Sequence: `27690551805476888`
- Size: 212 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:39:32 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`ba2235effd826be3baff6e5aebb8acc41466e49d2e911bbe658fd948de291d12`](https://horizon-testnet.stellar.org/transactions/ba2235effd826be3baff6e5aebb8acc41466e49d2e911bbe658fd948de291d12)
- Stellar Expert: [Transaction #19](https://stellar.expert/explorer/testnet/tx/ba2235effd826be3baff6e5aebb8acc41466e49d2e911bbe658fd948de291d12)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-BA2235EF.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-BA2235EF.md)

### Transaction #20 — 44174D6F

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542288
- Processed: 2026-12-31 16:38:22 UTC
- Source: `GAVZAL…JAUQFL` (full account: [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL))
- Sequence: `27690551805476889`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:41:17 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`44174d6f383d2f1bc75aa80f90161fbecad4d442498b1b3b8e915258e221b3d2`](https://horizon-testnet.stellar.org/transactions/44174d6f383d2f1bc75aa80f90161fbecad4d442498b1b3b8e915258e221b3d2)
- Stellar Expert: [Transaction #20](https://stellar.expert/explorer/testnet/tx/44174d6f383d2f1bc75aa80f90161fbecad4d442498b1b3b8e915258e221b3d2)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-44174D6F.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-44174D6F.md)

### Transaction #21 — 0301A746

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542317
- Processed: 2026-12-31 16:40:47 UTC
- Source: `GAVZAL…JAUQFL` (full account: [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL))
- Sequence: `27690551805476890`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:43:38 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`0301a7466a328a002745691bfb8cbf6e1b5ed66ee2b71f535dd1565f899888bc`](https://horizon-testnet.stellar.org/transactions/0301a7466a328a002745691bfb8cbf6e1b5ed66ee2b71f535dd1565f899888bc)
- Stellar Expert: [Transaction #21](https://stellar.expert/explorer/testnet/tx/0301a7466a328a002745691bfb8cbf6e1b5ed66ee2b71f535dd1565f899888bc)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-0301A746.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-0301A746.md)

## Live endpoint verification (2026-12-29T18:22Z)

- API health endpoint `https://aion-x-api-knbr.onrender.com/v1/health` → **HTTP 200** `{"status":"ok","service":"aion-x-api"}`
- Demo service `https://aion-x-demo.onrender.com/` → **HTTP 200** (`AION X — Agent Payment Guard`)
- Full Orbit integration demo `https://aion-x-full-orbit.onrender.com/` → **HTTP 200** (`AION X — Agent Payment Guard`)

Note: HTTP 200 confirms the hosted services respond; it does not prove every end-to-end workflow or database migration is deployed and verified on Render.

## What these records prove — and do not prove

The first twelve records independently confirm **12 successful native XLM payments on Stellar Testnet** totalling **3,143.0000000 XLM** at the stated verification time. Nine further transactions (#13–#23) have been added from owner-supplied metadata; their amounts are not supplied and are excluded from the aggregate until their operations are independently checked.

They do **not**, by themselves, prove that the AION X agent runtime initiated each transfer or that the full governed workflow was executed end-to-end. Do not infer that a payment passed AION X policy evaluation, distinct human approval, wallet-owner signing and internal reconciliation unless separate application-level evidence links the exact agent ID, intent ID, approval record, transaction hash and reconciliation record.

They do not establish Mainnet settlement, production readiness, an independent security audit, certification or regulatory approval.

## Judge verification procedure

1. Open each transaction-specific Stellar Horizon link above (and append `/operations` to verify the payment asset, amount and destination).
2. Confirm the network is Stellar Testnet.
3. Confirm the transaction hash, `successful: true`, ledger and UTC timestamp.
4. Record any discrepancy rather than silently altering the table.

## Canonical transaction evidence index

See [docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md](docs/evidence/STELLAR-TESTNET-EVIDENCE-INDEX.md) for the aligned index and detailed transaction notes.


### Transaction #16 — 8702A155

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542179
- Processed: 2026-12-31 16:29:17 UTC
- Source: `GAVZAL…JAUQFL` (abbreviated; full account as supplied in the explorer link)
- Sequence: `27690551805476885`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:32:13 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`8702a155cee8b4b87262510b016610a2691df2c86ffca5e4296ede30c2d34eec`](https://horizon-testnet.stellar.org/transactions/8702a155cee8b4b87262510b016610a2691df2c86ffca5e4296ede30c2d34eec)
- Stellar Expert: [Transaction #16](https://stellar.expert/explorer/testnet/tx/8702a155cee8b4b87262510b016610a2691df2c86ffca5e4296ede30c2d34eec)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-8702A155.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-8702A155.md)


### Transaction #17 — C0DDAF2E

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542217
- Processed: 2026-12-31 16:32:27 UTC
- Source: `GAVZAL…JAUQFL` (full account: [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL))
- Sequence: `27690551805476886`
- Size: 212 bytes
- Max fee: 0.0001 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-31 16:35:20 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`c0ddaf2e4056c6608ba3d694fcf986616d2372d73914189257b5f9f985ca9173`](https://horizon-testnet.stellar.org/transactions/c0ddaf2e4056c6608ba3d694fcf986616d2372d73914189257b5f9f985ca9173)
- Stellar Expert: [Transaction #17](https://stellar.expert/explorer/testnet/tx/c0ddaf2e4056c6608ba3d694fcf986616d2372d73914189257b5f9f985ca9173)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-C0DDAF2E.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-C0DDAF2E.md)


### Transaction #22 — 0AA8C8D1

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542339
- Processed: 2026-12-31 16:42:37 UTC
- Source: `GAVZAL…JAUQFL` (abbreviated)
- Sequence: `27690551805476891`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:45:27 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25`](https://horizon-testnet.stellar.org/transactions/0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25)
- Stellar Expert: [Transaction #22](https://stellar.expert/explorer/testnet/tx/0aa8c8d1333c7a35d309c1147769bc2f3250b0a0ec3d83df98c0e7b5f4aede25)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-0AA8C8D1.md)


### Transaction #23 — F3AECB26

- Status: Successful (owner-reported; independent Horizon re-check pending)
- Ledger: 6542362
- Processed: 2026-12-31 16:44:32 UTC
- Source: `GAVZAL…JAUQFL`
- Sequence: `27690551805476892`
- Size: 216 bytes
- Max fee / fee charged: 0.00001 XLM / 0.00001 XLM
- Valid before: 2026-12-31 16:47:24 UTC
- Amount, destination and operation: not supplied; not inferred.
- Transaction hash: [`f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c`](https://horizon-testnet.stellar.org/transactions/f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c)
- Stellar Expert: [Transaction #23](https://stellar.expert/explorer/testnet/tx/f3aecb269962053949d1b65b1b49597fec44e5ce41c3967a0562a9027c76d99c)
- Detailed record: [STELLAR-TESTNET-TRANSACTION-F3AECB26.md](docs/evidence/STELLAR-TESTNET-TRANSACTION-F3AECB26.md)
