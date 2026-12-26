# AION X — Full Orbit Testnet Demo

A browser-based demonstration of a policy-gated Stellar Testnet payment using the user's own Varial wallet (formerly Freighter).

## What this demo proves

- A wallet public address is connected and checked against Stellar Testnet.
- A constrained payment intent is validated in the browser (maximum 1 XLM, native XLM only, valid destination, fee ceiling).
- The exact unsigned transaction is handed to Varial for explicit human review and signature.
- The signed transaction is submitted to Stellar Testnet through Horizon.
- The app independently queries the transaction and its payment operation and compares source, destination, amount, asset type, success and ledger inclusion.

## Important security boundary

This is a hackathon demonstration, not a production authorization service. The policy checks in this standalone browser app are client-side and can be modified by a user. They are not a substitute for the server-side AION X policy engine, trusted authorization records, or isolated signer-side verification. The connected wallet retains its private keys; AION X never requests or receives a secret key. Use Testnet funds only.

## Requirements

- Node.js 22+
- A browser with the Varial wallet extension installed
- A Stellar Testnet account with test XLM

## Run locally

```bash
cd apps/demo
npm install
npm run dev
```

Open the local URL printed by Vite. Connect Varial with its network set to **Testnet**, enter a recipient G... public key and an amount up to 1 XLM, then run the policy checks. Review the transaction in Varial and approve it only if the details are correct.

## Build

```bash
npm run build
npm run preview
```

## Network and asset

- Network: Stellar Testnet
- Horizon: https://horizon-testnet.stellar.org
- Asset: native XLM (not USDC)
- Wallet SDK: `@stellar/varial-sdk` 7.0.0
- Stellar SDK: `@stellar/stellar-sdk` 17.5.0

The app only displays a transaction hash after Horizon submission and a subsequent transaction/operation read-back match. A successful local build, wallet prompt, or submission response alone is not represented as independent ledger verification.
