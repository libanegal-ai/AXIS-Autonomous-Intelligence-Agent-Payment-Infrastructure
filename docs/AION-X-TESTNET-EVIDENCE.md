# AION X — Consolidated Stellar Testnet Payment Evidence

**Evidence snapshot:** 27 December 2026  
**Network:** Stellar Testnet  
**Asset:** Native XLM  
**Source account:** `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL`  
**Evidence classification:** Transaction identifiers and explorer summaries supplied by the project owner or already recorded in the repository. This file consolidates transaction evidence; it is not an independent audit or proof that each payment was initiated through AION X governance.

## Summary

- **Six distinct transaction hashes** are currently itemised in repository evidence.
- All six are recorded as **Successful** in the supplied/repository explorer records.
- Five transactions have known amounts totalling **32 XLM**; the amount for transaction `cb325c84…a88137be` was not included in the supplied summary and is marked unknown rather than assumed.
- Recorded network fees total **0.00006 XLM** (six × 0.00001 XLM).
- The project owner has reported seven successful payments. The seventh transaction hash and its transaction details have not yet been supplied or located in the reviewed repository snapshot, so it is deliberately not invented or counted here.
- A previously reported balance difference of 73 XLM (10,000 XLM initial allocation less 9,927 XLM remaining) is an owner-reported aggregate, not a transaction-level reconciliation. Against the five known amounts (32 XLM), **41 XLM of the reported 73 XLM difference is not explained by the currently itemised known amounts**; the amount for transaction `cb325c84…a88137be` is also unknown and must be established before reconciling the aggregate.

## Transaction register

| # | Amount | Ledger | Processed (UTC) | Fee | Sequence | Transaction hash | Explorer |
|---:|---:|---:|---|---:|---:|---|---|
| 1 | 10 XLM | 6447384 | 2026-12-26 04:49:40 | 0.00001 XLM | 27690551805476865 | `d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099) |
| 2 | Not supplied | 6470858 | 2026-12-27 13:25:50 | 0.00001 XLM | 27690551805476866 | `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 3 | 1 XLM | 6473392 | 2026-12-27 16:57:00 | 0.00001 XLM | 27690551805476870 | `95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) · [Horizon](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 4 | 1 XLM | 6475229 | 2026-12-27 19:30:05 | 0.00001 XLM | 27690551805476871 | `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |
| 5 | 10 XLM | 6475275 | 2026-12-27 19:33:55 | 0.00001 XLM | 27690551805476872 | `4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/4c7196c9073cf7e74d8b86ee7ba3461b65191803a69031b8813691ef0f887414) |
| 6 | 10 XLM | 6475293 | 2026-12-27 19:35:25 | 0.00001 XLM | 27690551805476873 | `cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/cc25fab77b95e2225818a2467dc569c79b9e2499a7ba6daea728bce97da322b2) |

## Additional transaction metadata

### Transaction 1 — d60b7eb7…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.0001 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-26 04:51:31 UTC

### Transaction 2 — cb325c84…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.001 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-27 13:28:40 UTC

### Transaction 3 — 95770f22…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.0002 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-27 16:59:54 UTC

### Transaction 4 — f3bce35a…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.0008402 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-27 19:32:57 UTC

### Transaction 5 — 4c7196c9…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.000035 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-27 19:36:45 UTC

### Transaction 6 — cc25fab7…

- Status: Successful
- Transaction size: 216 bytes
- Maximum fee: 0.000898 XLM
- Fee charged: 0.00001 XLM
- Valid before: 2026-12-27 19:38:20 UTC

## What these records establish

These records establish that six distinct Stellar Testnet transactions are individually identified in the evidence reviewed and are recorded as successful in the supplied/repository explorer summaries. Amounts are shown only where they are present in the supplied records or existing repository evidence; the amount for transaction 2 was not provided and is intentionally left unknown. Fees are transcribed from the supplied/repository summaries. A judge can open each transaction hash using the explorer links.

## What these records do not establish

- They do not prove that the six transfers were initiated through the AION X governed-payment UI/API.
- They do not, by themselves, link any transaction to a specific AION X payment intent, policy decision, approval identities, wallet-link identity proof, pre-broadcast hash reservation, or AION X reconciliation record.
- They do not prove the seventh reported payment until its hash and details are added.
- They do not independently reconcile the reported 10,000 XLM starting balance and 9,927 XLM remaining balance.
- Stellar Testnet XLM is not mainnet value and these are not real-money payments.
- They do not establish production readiness, custody capability, security certification, regulatory approval or an independent security audit.

## Evidence needed to upgrade a transfer to a governed-payment proof

For each claimed governed payment, retain a linked, sanitised evidence bundle containing:

1. AION X payment intent ID and creation timestamp.
2. The applicable organization policy snapshot and policy decision.
3. Two distinct approver identities (pseudonymised) and approval timestamps, with requester self-approval denial where relevant.
4. The wallet-linked signer identity and explicit wallet approval evidence.
5. The exact signed-envelope transaction hash reserved by AION X before broadcast.
6. The matching Stellar Testnet transaction hash, operation fields and ledger.
7. AION X Horizon reconciliation result showing the intent marked CONFIRMED.
8. The exact API/demo commit SHA and a redacted screenshot or recording.

Do not publish seed phrases, private keys, MFA codes, passwords, access tokens, QR pairing secrets or raw authorization headers.
