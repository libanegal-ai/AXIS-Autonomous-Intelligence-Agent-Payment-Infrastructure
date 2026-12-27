# AION X — Full Orbit Testnet Demo

A browser-based demonstration of a policy-gated Stellar Testnet payment using the user's own Varial wallet (formerly Freighter).

## What this demo proves

- A wallet public address is connected and checked against Stellar Testnet.
- The local fallback validates a constrained payment intent in the browser (maximum 1 XLM, native XLM only, valid destination and fee ceiling).
- The exact unsigned transaction is handed to Varial for explicit human review and signature.
- The signed XDR is checked again against source, destination, amount, native asset, network, fee ceiling and unchanged transaction hash before it is submitted to Stellar Testnet through Horizon.
- The app independently queries the transaction and its payment operation and compares source, destination, amount, asset type, success and ledger inclusion.

## Optional AION X backend policy integration

The demo can authenticate to the NestJS API and request a server-side authorization before it opens the wallet signing prompt. It sends the active agent UUID, organization, amount, asset code (`XLM`), network (`stellar-testnet`), recipient, and connected wallet public address. The API checks the active agent, organization freeze, spending policy, recipient/network allowlists, limits, approval threshold, idempotency, and binds the request to the submitted source wallet address.

To enable this path:

1. Configure and start the API from `apps/api` using PostgreSQL and the environment in `.env.example`.
2. Apply migrations with `npx prisma migrate deploy` and generate the Prisma client with `npx prisma generate`.
3. Set `CORS_ORIGINS=http://localhost:5173` in the API environment (or the exact HTTPS origin serving the demo), then restart the API.
4. Use an existing active API account with an organization membership and an `OPERATOR` or higher role.
5. Ensure the organization has an `ACTIVE` agent and an enabled `XLM` policy whose recipient allowlist contains the destination and whose network allowlist contains `stellar-testnet`.
6. In the demo, authenticate to `http://localhost:3000/v1`, select the organization, and enter the active agent UUID.

The API login token is kept in page memory only; the password and MFA code fields are cleared after successful login. A policy response of `PENDING_APPROVAL` blocks the wallet signing step. An approver must decide through the authenticated API before a new request can be made. This browser demo still does not call the backend isolated signing coordinator. After the wallet signs and Horizon independently confirms the Testnet payment, the demo attempts the API `verify-testnet` reconciliation endpoint for the authorization. If reconciliation fails, the UI reports that separately and does not claim the backend authorization was marked executed. Do not represent the optional local-only fallback as server-side policy enforcement.

## Important security boundary

This is a hackathon prototype, not a production payment service. If the optional API is connected, the backend enforces its configured organization policy and binds the authorization to the connected source address, destination, amount and Testnet network. If the API is not connected, only local demo rules are used and can be modified by the user. The browser demo does not yet call the backend isolated signing coordinator. When the API path is used, it attempts to reconcile a Horizon-confirmed Testnet payment to the API authorization record; a failed reconciliation is shown separately from ledger verification. The connected wallet retains its private keys; AION X never requests or receives a secret key. Use Testnet funds only.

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
