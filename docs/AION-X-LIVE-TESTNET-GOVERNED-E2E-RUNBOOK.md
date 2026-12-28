# AION X — Live Governed Stellar Testnet E2E Runbook

**Status:** Execution procedure prepared; live wallet/Horizon evidence not yet recorded.
**Scope:** One low-value native XLM Stellar Testnet payment through the complete AION X agent-to-ledger governance path.
**Network:** Stellar Testnet only.
**Production status:** This procedure does not establish Mainnet support, production readiness, certification, or security assurance.

## 1. Preconditions

- Use an isolated AION X PostgreSQL 16 staging database. Never point this run at another project's database or production data.
- Deploy the exact reviewed PR stack after migration-history review. Record the API commit SHA and demo build SHA.
- Apply ordered Prisma migrations from a clean database and verify the schema before creating test data.
- Configure the API with the exact demo origin in `CORS_ALLOWED_ORIGINS` and the matching canonical `WALLET_LINK_DOMAIN`.
- Configure the demo with `VITE_API_BASE_URL` (HTTPS for remote environments) and, for mobile, `VITE_WALLETCONNECT_PROJECT_ID`.
- Create two separate human accounts in the same organization:
  - Credential issuer: ADMIN or OWNER; may configure policy and issue the agent credential.
  - Approver: a different OWNER; must not be the credential issuer.
- Create one ACTIVE AION agent in that organization.
- Fund a dedicated Stellar Testnet wallet with test XLM. Never use a Mainnet wallet or real funds.
- Use a controlled recipient address that is not the source wallet. Record both public addresses in the evidence sheet.

## 2. Configure policy

Using the authenticated human ADMIN/OWNER session, configure an enabled policy for the test agent:

- Asset allowlist: `native` only.
- Recipient allowlist: the exact controlled Testnet recipient.
- Per-transaction ceiling: a small test value that safely exceeds the planned transfer.
- Daily limit: a small test budget that safely covers only the planned transfer and any explicitly approved retry.
- Approval threshold: set below the planned transfer so distinct OWNER approval is required.

Record the policy ID, version, limits and recipient allowlist. Do not use a permissive wildcard policy.

## 3. Issue and use the agent credential

1. Authenticate the credential issuer and select the correct organization.
2. Issue a short-lived credential for the ACTIVE agent (one-day expiry is sufficient for this test).
3. Record the credential ID, scope and expiry only. Never record the raw bearer token in evidence, screenshots, logs or issue comments.
4. Confirm the scope is exactly `payments:intents:create`.
5. Submit a payment request from the browser using the credential. The API must derive organization and agent identity from the credential.
6. Confirm the returned PaymentIntent identifies the expected agent and is `PENDING_HUMAN_APPROVAL`.
7. Confirm the audit record attributes the request to the agent principal, not a synthetic human user.

## 4. Verify approval separation

1. Attempt approval using the human account that issued the agent credential. The API must reject it.
2. Authenticate the separate OWNER account in the same organization.
3. Approve the pending intent.
4. Confirm `approvedByUserId` identifies the separate OWNER and the state becomes `OWNER_APPROVED`.
5. Confirm the API rejects agent-originated intents whose credential issuer provenance is missing. Such intents must fail closed rather than silently permit approval.

Do not proceed if the issuer can approve the intent.

## 5. Verify wallet identity

1. Connect the dedicated Stellar Testnet wallet in the demo.
2. Complete the SEP-53 message-signing challenge.
3. Confirm the API records the wallet as VERIFIED for the same human user and organization.
4. Confirm the linked public address exactly matches the wallet shown in the wallet UI.
5. Confirm no private key, seed phrase or recovery phrase is sent to AION X.

A wallet-link proof establishes control of the public address; it does not itself approve or execute a payment.

## 6. Execute one governed payment

1. Review the intent ID, amount, native XLM asset, recipient, policy decision and approval state in the browser.
2. The linked wallet owner reviews the transaction details in the wallet and signs locally.
3. Confirm the API accepts the signed XDR only if network, source, destination, exact amount, asset, memo, fee ceiling, time bounds and wallet signature match the PaymentIntent.
4. Before broadcast, confirm the API has persisted the exact transaction hash, signer user, signer wallet and signature expiry, with an audit event and state `SIGNED`.
5. Compare the browser-computed transaction hash with the API-reserved hash. They must be identical.
6. Confirm the browser broadcasts only the exact signed XDR whose hash was reserved. If reservation fails or the hash differs, broadcast must stop.
7. After broadcast, allow the API to query Stellar Testnet Horizon independently.
8. Confirm the API records `CONFIRMED` only when Horizon's transaction and payment operation match the reserved hash, source, destination, amount, native asset and memo.

Do not manually mark an intent submitted or confirmed. Do not rebroadcast after a timeout; refresh and reconcile the existing reserved hash first.

## 7. Required evidence bundle

Store only non-secret evidence:

- API commit SHA, demo build SHA, migration set and deployment identifier.
- Testnet network identifier and test date/time.
- Organization ID, agent ID, policy ID/version and credential ID (never the token).
- PaymentIntent ID and lifecycle transition audit events.
- Issuer user ID and distinct approver user ID.
- Linked wallet public address and verification timestamp.
- Reserved transaction hash and Horizon transaction URL.
- Horizon ledger, transaction success result and exact payment operation fields.
- Screenshots of wallet approval and final AION X reconciliation, with emails, tokens and unrelated account data redacted.
- Test result for issuer self-approval rejection and missing-provenance fail-closed behavior.

The transaction hash is public Testnet evidence, but still review screenshots and logs for personal data before publishing.

## 8. Acceptance criteria

The run passes only if all of the following are true:

- Agent credential is organization/agent-bound, short-lived, revocable and scoped only to intent creation.
- The API records the agent as requester and the exact credential used.
- Credential issuer cannot approve; a different OWNER can approve.
- Wallet identity is verified through SEP-53 and bound to the correct user/organization.
- Signed XDR exactly matches the approved intent and linked wallet.
- The exact hash is reserved and audited before broadcast.
- Browser broadcasts only after reservation success.
- Horizon independently confirms the exact reserved transaction and operation.
- Audit chain verifies after the full lifecycle.
- No private key or seed phrase enters API storage, logs or browser application storage.

Any mismatch, missing evidence, unexpected state transition, or reconciliation ambiguity is a FAIL / STOP. Preserve the reserved intent for investigation; do not repeat the payment.

## 9. Evidence record template

| Field | Recorded value |
|---|---|
| API commit | Pending |
| Demo build | Pending |
| Migration set | Pending |
| Testnet source wallet | Pending |
| Testnet recipient | Pending |
| Agent ID | Pending |
| Policy ID/version | Pending |
| Credential ID / expiry | Pending |
| PaymentIntent ID | Pending |
| Issuer / approver IDs | Pending |
| Reserved transaction hash | Pending |
| Horizon ledger | Pending |
| Final AION X status | Pending |
| Audit verification | Pending |
| Result | NOT RUN |

## 10. Stop conditions

Stop immediately if the API origin is not HTTPS outside localhost, the wrong organization is selected, the agent or policy is inactive, the wallet address differs, the policy does not require the expected approval, the credential issuer can approve, the XDR differs from the intent, the reserved hash differs from the locally computed hash, Horizon reports a mismatch/failure, or the browser proposes a second broadcast for an already reserved hash.
