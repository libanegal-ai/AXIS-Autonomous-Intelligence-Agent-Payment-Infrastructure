# AION X API — Identity and Governed Payment Foundation

This directory contains the NestJS and Prisma API foundation for AION X.

## Implemented foundations

- Versioned NestJS API and `/v1/health` endpoint.
- PostgreSQL schema for organisations, users, memberships, agents, permissions, wallet metadata, double-entry ledger records and hash-chained audit events.
- Authentication/session and organization-role guard modules.
- Persisted per-agent payment policies and payment intents.
- Deterministic payment policy evaluation using exact seven-decimal arithmetic.
- Per-transaction and UTC-day spend caps, exact asset and Stellar-recipient allowlists, idempotency keys and owner approval workflow.
- PostgreSQL migration and CI integration tests for the payment engine.
- Per-agent machine credentials: one-time bearer-token issuance, hash-only storage, expiry, revocation and agent-status enforcement.
- Dedicated agent-runtime payment-intent endpoint; machine requests are attributed to the authenticated agent and remain subject to the same deterministic policy and audit transaction.

## Local setup

1. Install Node.js 22 or later and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma validate` and `npx prisma generate`.
5. Apply reviewed migrations with `npx prisma migrate deploy` (or create a development migration with `npx prisma migrate dev`). The initial-core migration is for a fresh database; an existing database must first be inspected and safely baselined rather than blindly replaying the initial migration.
6. Run `npm run typecheck` and `npm run test:identity`.
7. Start the API with `npm run start:dev`.

## Governed payment API

All routes use the `/v1` prefix, a bearer session token and the `X-Organization-Id` header.

- `POST /v1/organizations/current/agents/:agentId/payment-policy` — ADMIN or OWNER creates/updates the agent policy.
- `GET /v1/organizations/current/agents/:agentId/payment-policy` — read the policy.
- `POST /v1/organizations/current/payment-intents` — OPERATOR or higher creates a policy-checked intent; requires an `Idempotency-Key` header.
- `GET /v1/organizations/current/payment-intents` — list organization intents.
- `PATCH /v1/organizations/current/payment-intents/:intentId/cancel` — ADMIN or OWNER cancels an intent that has not been submitted to the network.
- `PATCH /v1/organizations/current/payment-intents/:intentId/decision` — OWNER approves or rejects an intent awaiting human approval; approval is blocked if its policy has since changed or been disabled.
- `POST /v1/organizations/current/agents/:agentId/credentials` — ADMIN or OWNER issues a scoped machine credential; the raw token is returned once only. Optional `expiresInDays` is limited to 1–90.
- `GET /v1/organizations/current/agents/:agentId/credentials` — ADMIN or OWNER lists credential metadata; token hashes and raw tokens are never returned.
- `DELETE /v1/organizations/current/agents/:agentId/credentials/:credentialId` — ADMIN or OWNER revokes a credential.
- `POST /v1/agent-runtime/payment-intents` — agent bearer credential creates an intent for its own agent identity; requires `Idempotency-Key` and a JSON body containing `amount`, `assetId`, `recipient`, and optional `memo`. The caller cannot choose an organization or another agent ID.

Policy example:

```json
{
  "enabled": true,
  "maxPerTransaction": "25",
  "dailyLimit": "100",
  "approvalThreshold": "10",
  "allowedAssets": ["native"],
  "allowedRecipients": ["G..."]
}
```

An intent below the approval threshold is marked `READY_FOR_OWNER_SIGNATURE`; one at or above the threshold is `PENDING_HUMAN_APPROVAL`. Owner approval changes the state to `OWNER_APPROVED`. These states are authorization records only; they do not sign, submit or confirm a Stellar transaction.

## Safety and release boundaries

- The payment policy evaluator is deterministic and fails closed on invalid values or policy violations.
- Daily reservations include pending approval, ready-for-signature, owner-approved, submitted and confirmed intents. Rejected intents do not consume the daily allowance.
- Payment-intent creation uses a PostgreSQL serializable transaction and organization-scoped idempotency key to reduce concurrent overspend and duplicate requests.
- Audit events for policy changes, intent creation, owner decisions and cancellation are appended to the same PostgreSQL transaction as the corresponding payment write. If audit-chain persistence fails, the payment write rolls back as well.
- Stellar account/asset identifiers currently receive format checks only; full StrKey checksum and asset verification must be performed by the Stellar SDK integration before signing or submission.\n- This API does not expose private keys to agents and does not implement wallet custody, transaction signing, Stellar submission, Horizon reconciliation or ledger posting.
- Agent credentials carry only `payments:intents:create`. They cannot list organization intents, change policy, approve/reject/cancel intents, sign, broadcast, reconcile, link wallets or access private keys. Paused/revoked agents, expired credentials and revoked credentials fail authentication. Only the token digest is stored; the raw token is shown once at issuance.
- Machine-created payment intents store `createdByAgentId` and set `createdByUserId` to null; their audit events identify `actorAgentId`. Human approval remains a separate OWNER action. Agent credentials do not confer signing authority.
- Live desktop/mobile wallet compatibility, PostgreSQL endpoint acceptance tests in the deployed environment and independent security review remain separate release gates.
- Never commit real secrets, private keys, seed phrases or production database credentials.
