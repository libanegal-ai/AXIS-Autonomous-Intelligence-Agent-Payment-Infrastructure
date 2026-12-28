# AION X — Stellar Testnet Transaction Evidence Index

**Prepared:** 28 December 2026  
**Network:** Stellar Testnet  
**Purpose:** Public index of transaction evidence currently available for AION X.  
**Evidence standard:** A transaction is listed only where its exact hash is available. The links point to public explorers; this document does not claim a fresh live Horizon API check was completed during preparation.

## Published transaction records

| # | Amount | Status recorded | Ledger | Processed (UTC) | Transaction hash |
|---:|---:|---|---:|---|---|
| 1 | 10 XLM | Successful | 6470858 | 2026-12-27 13:25:50 | [cb325c84…88137be](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be) |
| 2 | 1 XLM | Successful | 6473392 | 2026-12-27 16:57:00 | [95770f22…574a3b](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) |
| 3 | 1 XLM | Successful (owner-reported evidence) | 6475229 | 2026-12-27 19:30:05 | [f3bce35a…e26c650](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650) |

## Detailed references

### 1. 10 XLM — transaction cb325c84…
- Network: Stellar Testnet
- Asset: native XLM
- Amount: 10 XLM
- Status: Successful
- Ledger: 6470858
- Processed: 2026-12-27 13:25:50 UTC
- Hash: `cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be`
- [Stellar Horizon](https://horizon-testnet.stellar.org/transactions/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be)

### 2. 1 XLM — transaction 95770f22…
- Network: Stellar Testnet
- Asset: native XLM
- Amount: 1 XLM (owner-confirmed)
- Status: Successful
- Ledger: 6473392
- Processed: 2026-12-27 16:57:00 UTC
- Source: `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL`
- Fee charged: 0.00001 XLM
- Hash: `95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b`
- [Stellar Expert](https://stellar.expert/explorer/testnet/tx/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b) · [Stellar Horizon](https://horizon-testnet.stellar.org/transactions/95770f22ea674018da21c92ca7a60b28a8135b696dde541a840a3162da574a3b)
- [Detailed evidence record](STELLAR-TESTNET-TRANSACTION-95770F22.md)

### 3. 1 XLM — transaction f3bce35a…
- Network: Stellar Testnet
- Asset / amount: native XLM / 1 XLM (owner-reported)
- Status: Successful (owner-reported)
- Ledger: 6475229
- Processed: 2026-12-27 19:30:05 UTC
- Source account: `GAVZ…JAUQFL` (abbreviated in supplied evidence)
- Destination: Binance deposit account `GABF…` (abbreviated in supplied evidence)
- Hash: `f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650`
- [Stellar Horizon](https://horizon-testnet.stellar.org/transactions/f3bce35ad1310a08e47e8a97d4ba27ef77e3755aa311a13bf6386adc9e26c650)

## Remaining owner-reported transactions

The project owner reports **seven successful Stellar Testnet transfers** and states that evidence exists for all seven. Only the three exact hashes above are currently available in this repository working context. The other four transactions are intentionally not listed until their exact hashes and metadata are supplied and checked. No hashes, amounts, recipients, timestamps or ledger numbers are inferred or fabricated.

## Evidence boundaries

- All entries are Stellar **Testnet** evidence, not mainnet value or proof of real-world commercial settlement.
- Successful wallet transfers do not by themselves demonstrate that the AION X application or an AI agent originated the payment.
- They do not prove the full policy → human approval → wallet-owner signing → settlement verification workflow.
- Do not claim production readiness, independent security approval, certification or regulatory authorization from these records.
