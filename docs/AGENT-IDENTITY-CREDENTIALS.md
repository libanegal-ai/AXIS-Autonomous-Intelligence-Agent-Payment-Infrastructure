# AION X Agent Identity & Credential Lifecycle

## Scope

This implementation introduces organization-scoped agent API credentials for one deliberately narrow capability: submitting a payment intent request. It does not grant an agent wallet access, signing authority, approval authority, or unrestricted API access.

## Human administration

An authenticated organization member with the ADMIN role manages agents and credentials:

- `GET /agents` — list agents in the selected organization (metadata only).
- `POST /agents` — create an agent. JSON body: `{"name":"procurement-worker","description":"Optional purpose" }`. New agents always start PAUSED.
- `PATCH /agents/:agentId/status` — set `ACTIVE`, `PAUSED` or `REVOKED`. A revoked agent cannot be reactivated; create a new agent instead.
- `POST /agents/:agentId/credentials` — issue a credential. JSON body: `{"label":"procurement-worker","expiresInDays":30}`.
- `GET /agents/:agentId/credentials` — list metadata only; token material is never returned.
- `DELETE /agents/:agentId/credentials/:credentialId` — revoke a credential.

A newly issued token is returned once as `aiox_agent_...` alongside credential metadata. Store it in the agent runtime's secret manager. The API persists only a SHA-256 digest and a short display prefix. Credentials expire after at most 90 days. Only the fixed `payments:intents:create` scope is currently issuable.

## Agent runtime

The agent authenticates with:

- `Authorization: Bearer aiox_agent_...`
- `X-Organization-Id: <organization UUID>`

It may submit a payment request to:

- `POST /agent-runtime/agents/:agentId/payment-intents`

The credential is bound to one agent and one organization, and the URL agent ID must match. Credentials for paused or revoked agents are rejected. The endpoint is rate-limited to 60 requests per credential per minute.

## Payment governance boundary

Agent-originated intents are attributed to the credential's sponsoring human user and the agent ID. Existing payment policy checks and idempotency rules still apply. The sponsoring user is the recorded requester and cannot approve their own payment. A separate authorized human must approve the intent. The agent cannot call the human-session approval, wallet-link, submission, or reconciliation endpoints using its agent credential. Wallet signing remains in the human wallet-owner flow; no private key is issued to or held by an agent.

## Security and operational notes

- Credential values are shown only at issuance; listing never reveals secrets.
- Revocation and issuance are recorded in the organization's hash-chained audit log.
- Organization and agent binding is checked on every authenticated request. The agent must remain active, and the sponsoring user must remain active and retain OWNER/ADMIN membership in that organization.
- Credential expiry and active-agent status are checked on every request.
- This release uses a fixed, least-privilege scope rather than accepting caller-selected scopes.
- The credential rate-limit counter is persisted in PostgreSQL.
- A request already authenticated immediately before a concurrent revocation may finish; subsequent authentication attempts are rejected.
- Use TLS in transit and a dedicated secret manager for agent-side storage. Never put credentials in source control, browser bundles, logs, or model prompts.

## Validation status

PostgreSQL integration coverage exercises agent creation, initial PAUSED state, activation, pause and irreversible revocation, credential issuance, organization isolation, agent attribution, sponsor self-approval denial, separate human approval, rate limiting, expiry, sponsor membership removal, credential revocation, and audit-chain integrity. The test must run against an isolated disposable PostgreSQL database. Passing source review or Prisma schema validation alone is not evidence that the integration test has passed. Production use remains blocked pending green exact-commit CI, live wallet compatibility testing, and independent security review.
