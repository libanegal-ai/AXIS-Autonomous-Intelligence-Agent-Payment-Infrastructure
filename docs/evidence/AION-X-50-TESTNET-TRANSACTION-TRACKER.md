# AION X — 50 Stellar Testnet Transaction Evidence Tracker

**Target:** 50 successful Stellar Testnet transactions  
**Network:** Stellar Testnet  
**Asset scope:** Native XLM only for the current demo  
**Rule:** Count a transaction only after its hash is recorded and its successful result is independently checked against Stellar Horizon. A transaction record alone does not prove the complete AION X governed-payment workflow.

## Evidence standard

For every transaction, record:
- Full transaction hash and Horizon explorer/API reference.
- Successful status and ledger sequence.
- UTC timestamp.
- Source and destination public addresses, where available.
- Asset and exact amount, where available.
- Fee charged and operation details, where available.
- Related AION X payment-intent, policy decision, distinct human approval, wallet-signing and reconciliation/audit references, when that workflow was actually used.

Never publish secret keys, seed phrases, credentials, session tokens or private customer data. Do not infer missing amounts, destinations or workflow steps. Mark owner-reported details as such until independently verified.

## Current evidence register

The following seven transaction records have been added to the repository evidence set. Their evidence quality varies; this is not a claim that all seven independently prove the full AION X lifecycle.

| # | Transaction hash | Ledger | Evidence file | Status |
|---:|---|---:|---|---|
| 1 | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` | 6470858 | [CB325C84](STELLAR-TESTNET-TRANSACTION-CB325C84.md) | Recorded; details include owner-supplied evidence |
| 2 | `95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b` | 6473392 | [95770F22](STELLAR-TESTNET-TRANSACTION-95770F22.md) | Recorded; Horizon verification should be rechecked |
| 3 | `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650` | 6475229 | [F3BCE35A](STELLAR-TESTNET-TRANSACTION-F3BCE35A.md) | Owner-reported details |
| 4 | `4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414` | 6475275 | [4C7196C9](STELLAR-TESTNET-TRANSACTION-4C7196C9.md) | Owner-reported details |
| 5 | `cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2` | 6475293 | [CC25FAB7](STELLAR-TESTNET-TRANSACTION-CC25FAB7.md) | Owner-reported; amount not supplied |
| 6 | `d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099` | 6447384 | [D60B7EB7](STELLAR-TESTNET-TRANSACTION-D60B7EB7.md) | Owner-reported details |
| 7 | `505e08ebd84be05dfab90648a2c1bc08bf8393b34f848d6277d6230700f72c9d` | 6493679 | [505E08EB](STELLAR-TESTNET-TRANSACTION-505E08EB.md) | Network-level record; amount/destination not supplied |

## Progress

- Evidence records listed: **7 / 50**
- Remaining target: **43**
- Fully independently rechecked in this tracker: **Not yet established**
- Complete governed AION X lifecycle demonstrated for every row: **Not established**

Do not treat the seven listed rows as independently verified until each record has been checked against the current Stellar Testnet Horizon response. Update this tracker only when the corresponding evidence file exists and the transaction is confirmed successful.

## Remaining slots

| # | Transaction hash | Ledger | Evidence file | Status |
|---:|---|---:|---|---|
| 8 | — | — | Pending | Not yet submitted |
| 9 | — | — | Pending | Not yet submitted |
| 10 | — | — | Pending | Not yet submitted |
| 11 | — | — | Pending | Not yet submitted |
| 12 | — | — | Pending | Not yet submitted |
| 13 | — | — | Pending | Not yet submitted |
| 14 | — | — | Pending | Not yet submitted |
| 15 | — | — | Pending | Not yet submitted |
| 16 | — | — | Pending | Not yet submitted |
| 17 | — | — | Pending | Not yet submitted |
| 18 | — | — | Pending | Not yet submitted |
| 19 | — | — | Pending | Not yet submitted |
| 20 | — | — | Pending | Not yet submitted |
| 21 | — | — | Pending | Not yet submitted |
| 22 | — | — | Pending | Not yet submitted |
| 23 | — | — | Pending | Not yet submitted |
| 24 | — | — | Pending | Not yet submitted |
| 25 | — | — | Pending | Not yet submitted |
| 26 | — | — | Pending | Not yet submitted |
| 27 | — | — | Pending | Not yet submitted |
| 28 | — | — | Pending | Not yet submitted |
| 29 | — | — | Pending | Not yet submitted |
| 30 | — | — | Pending | Not yet submitted |
| 31 | — | — | Pending | Not yet submitted |
| 32 | — | — | Pending | Not yet submitted |
| 33 | — | — | Pending | Not yet submitted |
| 34 | — | — | Pending | Not yet submitted |
| 35 | — | — | Pending | Not yet submitted |
| 36 | — | — | Pending | Not yet submitted |
| 37 | — | — | Pending | Not yet submitted |
| 38 | — | — | Pending | Not yet submitted |
| 39 | — | — | Pending | Not yet submitted |
| 40 | — | — | Pending | Not yet submitted |
| 41 | — | — | Pending | Not yet submitted |
| 42 | — | — | Pending | Not yet submitted |
| 43 | — | — | Pending | Not yet submitted |
| 44 | — | — | Pending | Not yet submitted |
| 45 | — | — | Pending | Not yet submitted |
| 46 | — | — | Pending | Not yet submitted |
| 47 | — | — | Pending | Not yet submitted |
| 48 | — | — | Pending | Not yet submitted |
| 49 | — | — | Pending | Not yet submitted |
| 50 | — | — | Pending | Not yet submitted |

## Evidence file template

Create one file per new transaction at `docs/evidence/STELLAR-TESTNET-TRANSACTION-<HASH-PREFIX>.md` using this structure:

```md
# Stellar Testnet Transaction — <HASH>

- Network: Stellar Testnet
- Status: <successful / pending / failed>
- Transaction hash: <full hash>
- Ledger: <ledger sequence>
- Timestamp (UTC): <timestamp>
- Source: <public address or not supplied>
- Destination: <public address or not supplied>
- Asset and amount: <asset and amount or not supplied>
- Fee charged: <fee or not supplied>
- Horizon reference: <URL or API evidence>
- AION X payment-intent reference: <reference or not applicable>
- Policy / approval / signing / reconciliation evidence: <references or not supplied>
- Evidence classification: <independently verified / owner-reported / incomplete>

Only state what the evidence supports. Do not expose secrets.
```
