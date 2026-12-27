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
8. Before broadcast, the browser derives the hash from the locally signed envelope and records that exact hash plus source address through `POST /payments/intents/:id/submission`. The API locks the intent to this single hash; replaying the same hash is idempotent and attempting a different hash is rejected.
9. Only after the API confirms durable recording does the browser broadcast that same signed envelope to Stellar Testnet. If the broadcast response is lost or ambiguous, the intent remains locked to the pre-recorded hash; the operator must reconcile that hash rather than create or sign a different payment.
10. The API independently queries Stellar Testnet Horizon and confirms the transaction and payment operation match the approved intent. The UI displays the transaction hash and final ledger receipt.

## 10 XLM Testnet demo preset

- The demo form starts with a 10 XLM payment amount, a 10 XLM per-transaction cap and a 10 XLM daily cap. This is a Testnet demonstration preset, not a production recommendation.
- If an organization already has a saved policy below either 10 XLM cap, the UI preserves the server-stored values. An organization OWNER or ADMIN must explicitly change both caps to at least 10 XLM and save the policy before a 10 XLM intent can be created.
- The daily cap includes existing submitted, confirmed and still-active reserved intents. A 10 XLM request can therefore be blocked if other payments have already consumed part of the daily allowance.
- The existing two-distinct-human-approval requirement remains unchanged. The wallet owner must review and sign the approved Testnet transaction explicitly.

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
- A pre-broadcast submission reservation intentionally favors duplicate-payment prevention over automatic retry. If broadcast is definitively rejected before reaching Stellar, the reserved intent may require an operator recovery procedure; do not create a second intent or submit a newly signed transaction until the original hash has been checked on Horizon.
- A successful CI run validates the reservation/idempotency logic but does not prove live Stellar Testnet broadcast, timeout recovery or ledger reconciliation.
- The API must already be deployed in a separate isolated Testnet environment with the required schema. Do not point this demo at production or another project’s database.
- This implementation candidate does not change deployment settings, databases, existing Render services or production infrastructure.
- CI passing does not constitute a real-device test or independent security review.

## Agent-originated intent API (candidate branch)

The API candidate now also supports a narrow agent-originated request path. This is separate from the browser demo, which remains operator-triggered.

1. An OWNER/ADMIN issues a credential for an ACTIVE agent using `POST /v1/agents/{agentId}/credentials`.
2. The issuing response displays the opaque `aiox_agent_` bearer token once. Store it in a secret manager; the database stores only its SHA-256 hash.
3. The agent calls `POST /v1/agent-runtime/agents/{agentId}/payment-intents` with `Authorization: Bearer <agent-token>` and `X-Organization-Id: <organization-uuid>`.
4. The runtime guard checks token validity, expiry, revocation, organization binding, agent binding, active agent state and sponsor membership.
5. The payment service creates an intent under the sponsor identity and records the agent attribution. Organization policy, idempotency, expiry and daily reservations remain in force.
6. A different authorized human approves the intent through the existing human payment-approval route.
7. The linked wallet owner reviews and signs locally. The agent credential cannot approve, sign, broadcast or reconcile.

Example agent request body:

```json
{
  "assetCode": "XLM",
  "amount": "1",
  "destination": "<stellar-testnet-public-key>",
  "idempotencyKey": "<unique-request-id>",
  "memo": "optional reference"
}
```

### Agent API negative-path checks

Before presenting this capability as judge-demonstrated, capture actual test evidence for:
- Credential used with the wrong organization ID.
- Credential used against a different agent ID.
- Revoked or expired credential.
- Paused agent or removed/inactive sponsor membership.
- Request exceeding organization payment policy.
- Sponsor attempting to approve their own intent.
- Repeated idempotency key and rate-limit boundary.

The automated PostgreSQL integration suite covers the credential lifecycle and approval separation. A live end-to-end browser-visible agent management flow is not yet implemented. Do not describe the operator-triggered browser demo as an autonomous agent UI.

