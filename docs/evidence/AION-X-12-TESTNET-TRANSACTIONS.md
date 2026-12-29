# AION X — 12 Stellar Testnet Payment Evidence

**Purpose:** Consolidate the twelve successful Stellar Testnet payments reported by the project owner. This file distinguishes records recoverable from the conversation archive from records whose complete evidence is still missing.

**Network:** Stellar Testnet  
**Asset scope:** Native XLM where the amount is recorded  
**Verification standard:** A transaction is independently verifiable only when its complete 64-character transaction hash is available and resolves on Stellar Testnet. Amounts and timestamps below are reported evidence, not independently re-queried Horizon results.

## Recovered transaction records

| # | Transaction hash | Ledger | Amount | Processed (UTC) | Recorded status / evidence |
|---:|---|---:|---:|---|---|
| 1 | `d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099` | 6447384 | 10 XLM | 2026-12-26 04:49:40 | Successful; fee 0.00001 XLM |
| 2 | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` | 6470858 | 10 XLM* | 2026-12-27 13:25:50 | Successful; fee 0.00001 XLM |
| 3 | `95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b` | 6473392 | 1 XLM | 2026-12-27 (time not recovered) | Successful; fee 0.00001 XLM |
| 4 | `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650` | 6475229 | 1 XLM | Not recovered | Successful; amount reported |
| 5 | `4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414` | 6475275 | 10 XLM | Not recovered | Successful; amount reported |
| 6 | `cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2` | 6475293 | Not recorded | Not recovered | Successful; amount not inferred |
| 7 | `71fcafe8f3e409c447e0c951f04c4df9a976c28234dc5dec96fd9968e65b6044` | 6477818 | Not recorded | 2026-12-27 23:05:50 | Successful; fee 0.00001 XLM |
| 8 | `505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d` | 6493679 | Not recorded | 2026-12-28 21:07:36 | Successful; fee 0.00001 XLM |
| 9 | `51f7234bd06cb5848f433d8f4a09c65fc1adb07a66637e9b4391de1e769bd296` | 6506927 | Not recorded | 2026-12-29 15:31:36 | Successful; source account shown as GAVZAL…JAUQFL |

\* The 10 XLM amount for ledger 6470858 was recorded in the project evidence summary; one earlier transaction detail omitted the amount. Confirm against the Stellar Testnet explorer before treating the amount as independently verified.

## Additional reported entries awaiting complete identifiers

| Report slot | Recovered information | What is missing |
|---:|---|---|
| 10 | Hash prefix: `706fff4648579c8e31427014b2d79d21904dc044…` | Full hash, ledger, amount and timestamp |
| 11 | User-reported successful payment | Full hash and transaction details not recovered from the available archive |
| 12 | User-reported successful payment | Full hash and transaction details not recovered from the available archive |

## Evidence status

- **9** records have complete transaction hashes in the recovered archive.
- **1** additional record has only a truncated hash and cannot yet be independently verified.
- **2** reported payment entries do not yet have transaction identifiers in the recovered archive.
- Therefore, this document records the user's report of **12 payments**, but it does **not** claim that all 12 have been independently verified.
- Do not invent missing hashes, amounts, ledger numbers, timestamps, or explorer links.

## Verification procedure

For each complete hash:
1. Open the Stellar Laboratory / Horizon Testnet transaction lookup.
2. Query the exact 64-character hash on **Testnet**, not Mainnet.
3. Confirm transaction result is successful.
4. Record the actual ledger, operation/payment amount, asset, source account, fee, and timestamp.
5. Attach or link the explorer/Horizon response in the evidence folder.

Suggested public explorer:
- https://stellar.expert/explorer/testnet

**Release note:** This file is an evidence index, not proof of a single end-to-end governed-agent workflow. Agent intent, policy decision, distinct human approval, wallet-owner signature, broadcast, Horizon verification, and application reconciliation must each have their own demonstrable evidence.
