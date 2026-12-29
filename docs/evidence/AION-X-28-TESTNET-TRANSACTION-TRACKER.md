# AION X — 10 Stellar Testnet Transaction Evidence Tracker

**Target:** 10 successful Stellar Testnet transactions  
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
| 8 | `15f44be0c9379d236b7be316a4a4645239edabbd9c9830710387b47b1ffe67b3` | 6496019 | [15F44BE0](STELLAR-TESTNET-TRANSACTION-15F44BE0.md) | Network-level record; amount/destination not supplied |
| 9 | `51aec0fcf57753a0767b9a1e08b4f8decc649073eab7fed81c9d3848ce5951c6` | 6496071 | [51AEC0FC](STELLAR-TESTNET-TRANSACTION-51AEC0FC.md) | Network-level record; amount/destination not supplied |
| 10 | `706fff4648579c8e31427014b2d79d21904dc0443e5f6b877215b35f150036cb` | 6496095 | [706FFF46](STELLAR-TESTNET-TRANSACTION-706FFF46.md) | Network-level record; amount/destination not supplied |

## Progress

- Evidence records listed toward the owner-stated target: **10 / 10**
- Remaining target: **0**
- Fully independently rechecked in this tracker: **Not yet established for all ten**
- Complete governed AION X lifecycle demonstrated for every row: **Not established**

The ten rows above reflect the owner's running-count corrections: six earlier transactions, the 505e08eb transaction, then 15f44be0, 51aec0fc and 706fff46. A separate successful transaction record, `4ea9298d7eabd11dbda073b189c12c3accd123216bc26348e46e779ef275897a` (ledger 6495710), is retained as supplemental Testnet evidence but is not included in the owner's stated ten-transaction tally. It must not be silently added to or substituted into the ten-row target.

The ten listed records are not all freshly independently rechecked in this tracker. Recheck each exact hash against the current Stellar Testnet Horizon response before describing the set as independently verified. These transfers do not establish that AION X originated them through its complete governed-agent workflow.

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
