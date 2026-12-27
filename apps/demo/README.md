# AION X — Full Orbit Testnet Demo

A browser-based demonstration of a policy-gated Stellar Testnet payment using the user's own Varial wallet (formerly Freighter).

## What this demo proves

- A wallet public address is connected and checked against Stellar Testnet.
- The local fallback validates a constrained payment intent in the browser (maximum 1 XLM, native XLM only, valid destination and fee ceiling).
- The exact unsigned transaction is handed to Varial for explicit human review and signature.
- The signed XDR is checked again against source, destination, amount, native asset, network, fee ceiling and unchanged transaction hash before it is submitted to Stellar Testnet through Horizon.
- The app independently queries the transaction and its payment operation and compares source, destination, amount, asset type, success and ledger inclusion.

## Optional AION X account and wallet identity integration

The demo can authenticate to the implemented NestJS account API, list the user's organization memberships, and verify/link a Stellar Testnet public address through the one-time SEP-53 wallet-link challenge. This proves control of the public address for the authenticated organization member; it does **not** grant payment authority or agent spending permission.

The current API branch implements authentication, organization membership lookup, and wallet-link challenge/verification/revocation. It does **not** currently implement the payment-authorization endpoints, spending-policy engine, approval workflow, isolated signing coordinator, or `verify-testnet` payment reconciliation endpoint previously described in this demo. Those payment API capabilities must not be assumed available. The demo therefore uses local browser-only rules for its Testnet payment flow, whether or not the account API is connected.

To use account and wallet linking, start the API with PostgreSQL, apply migrations, configure the exact CORS origin, authenticate with an existing account, select an organization, connect a Testnet wallet, and request wallet-link verification. The password and MFA input fields are cleared after successful login; the access token remains in page memory only.

## Important security boundary

This is a hackathon prototype, not a production payment service. The optional NestJS API currently supports account authentication, organization membership lookup, and SEP-53 wallet identity linking only. It does **not** enforce payment spending policies, authorize payment intents, run an approval workflow, operate an isolated signing coordinator, broadcast payments, or reconcile Testnet payments to a backend authorization record.

The Testnet payment demo applies browser-local validation rules. These rules are demonstration controls, not trusted server-side authorization, and must not be treated as a security boundary against a modified client. A connected wallet retains its private keys and requires explicit human review and signature; AION X never requests or receives a secret key. The demo submits the signed transaction to Stellar Testnet through Horizon and reads back the transaction and payment operation for ledger verification. This does not demonstrate autonomous agent spending or backend-authorized payment execution. Use Testnet funds only.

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

## iPhone / mobile wallet linking (WalletConnect v2)

The demo supports a mobile-browser connection path through Stellar Wallets Kit and WalletConnect v2. Configure the public WalletConnect project ID before starting the Vite demo:

```bash
# apps/demo/.env.local
VITE_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

Create the project ID in the WalletConnect Dashboard and allow the exact demo origin in its project settings. The ID is a public client identifier, not a wallet secret. Do not place private keys, seed phrases, or wallet recovery codes in this file.

On an iPhone, open the HTTPS demo URL in Safari (or open the URL in Varial's in-app browser), choose WalletConnect in the wallet selector, and approve the connection in Varial. The demo requests only the Stellar Testnet chain (`stellar:testnet`). For account linking, AION X issues a short-lived one-time challenge and asks the wallet to sign it using SEP-53; the API verifies the signature and signer address. For the Testnet payment demo, the same connected wallet also reviews and signs the unsigned XLM transaction through WalletConnect before AION X submits the signed envelope and independently verifies the ledger result. This account-link message signature alone does not authorize spending.

The browser-extension path remains available on desktop. Mobile WalletConnect requires a configured project ID and a real Varial Mobile approval; a successful local build does not prove a live wallet session. See the [Varial mobile connection guide](https://help.varialwallet.com/article/y848tzczm2-how-do-i-connect-to-dapps) and [Stellar Wallets Kit WalletConnect docs](https://stellarwalletskit.dev/wallets/wallet-connect.html).


## CI verification

The `AION X demo build` GitHub Actions workflow installs the demo dependencies and runs the TypeScript/Vite production build for changes to this demo.
