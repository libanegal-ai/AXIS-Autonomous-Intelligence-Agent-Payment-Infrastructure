# AION X — Governed Wallet Demo Integration

**Status:** Implementation candidate; validation pending on the exact branch head.  
**Scope:** Non-custodial Stellar Testnet only.

## Integrated flow

1. A human authenticates to the AION X API.
2. The user selects an organization and links a Stellar Testnet wallet through the existing one-time, domain-bound wallet-link challenge.
3. An organization OWNER or ADMIN configures the native XLM policy: per-transaction cap, daily cap and required approval count.
4. The demo submits a payment intent to `POST /payments/intents`. Policy enforcement, expiry, idempotency and daily reservation happen in the API.
5. A different authorized organization member reviews the request and records a human approval through `POST /payments/intents/:id/approvals`. The requester cannot approve their own intent.
6. Once the required distinct approvals are recorded, an authorized member with a wallet linked to their own account explicitly chooses **Sign & submit with wallet**.
7. The browser builds the exact approved native-XLM Testnet transaction. The wallet displays and signs it locally. The demo verifies the signed envelope matches the approved source, destination, amount, asset, network and fee ceiling.
8. The browser submits the signed envelope to Stellar Testnet, then records the transaction hash and source address through `POST /payments/intents/:id/submission`.
9. The API independently queries Stellar Testnet Horizon and confirms the transaction and payment operation match the approved intent. The UI displays the transaction hash and final ledger receipt.

## Security boundaries

- AI agents and the AION X API never receive wallet private keys or seed phrases.
- No server-side signing, custody, autonomous wallet signing or autonomous broadcasting.
- A payment intent is not a payment; only the separate human wallet signature can authorize the on-chain transaction.
- Requesters cannot approve their own payment. Approval decisions are unique per approver and intent.
- The API remains authoritative for policy, expiry, idempotency, daily limits and reconciliation. Browser validation is supplementary only.
- Only native XLM on Stellar Testnet is supported in this candidate.
- XLM amounts are restricted to Stellar's seven fractional decimal places; excess precision is rejected before intent creation.

## Required validation

- Exact-head GitHub Actions: demo TypeScript build, API typecheck, payment unit tests, disposable PostgreSQL integration tests and wallet-link tests.
- API-backed integration test covering policy create/read, intent creation, requester self-approval denial, distinct approvals, wallet submission recording and Horizon reconciliation.
- Manual Testnet exercise with a disposable wallet after CI passes. The owner must explicitly approve the wallet signature. No production wallet or real funds.
- Confirm a rejected wallet signature creates no submission and a failed/mismatched Horizon result is never shown as confirmed.

## Known limitations

- The demo currently uses one authenticated API session at a time. Distinct approvers must sign in as their own accounts; the signing wallet must be linked to the account that records the submission.
- The API must already be deployed in a separate isolated Testnet environment with the required schema. Do not point this demo at production or another project’s database.
- This implementation candidate does not change deployment settings, databases, existing Render services or production infrastructure.
- CI passing does not constitute a real-device test or independent security review.
