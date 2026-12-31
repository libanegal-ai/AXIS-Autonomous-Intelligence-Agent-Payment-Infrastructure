# AION X Machine-Agent Credential Runtime

Status: implemented on `main`; CI verification in progress. This is a Stellar Testnet-only capability and does not grant agents signing or broadcasting authority.

## Security boundary

A machine-agent credential is bound to one organization and one agent. It is issued by an organization ADMIN for 1–90 days, returned once, stored only as a SHA-256 digest of a 256-bit random secret, and initially inactive. An ADMIN must activate it separately. Credentials can be revoked; expiry, revocation, paused/revoked agent state, missing issuer membership, inactive issuer account, or missing scope all deny authentication.

The only supported scope is `payment_intents:create`. Credentials cannot approve or reject requests, configure policies, link wallets, reserve transaction hashes, sign XDR, broadcast transactions, reconcile payments, or access wallet keys.

The runtime applies a per-credential limit of 60 requests per minute. The current limiter is process-local; this is suitable only for the current single-instance demo configuration. A multi-instance or production rollout must replace it with a shared atomic limiter (for example, PostgreSQL or Redis) and add abuse monitoring.

## Lifecycle endpoints

All administrative routes require a human Bearer session plus `X-Organization-Id` and OWNER/ADMIN role.

- `GET /v1/organizations/current/agent-credentials` — list metadata only; raw secrets and hashes are never returned.
- `POST /v1/organizations/current/agent-credentials` — issue an inactive credential. Body: `{ "agentId": "<uuid>", "label": "runtime", "ttlDays": 30 }`. The response contains `credential` once; store it securely immediately.
- `POST /v1/organizations/current/agent-credentials/:id/activate` — activate an unexpired credential for an active agent.
- `POST /v1/organizations/current/agent-credentials/:id/revoke` — revoke immediately.

## Agent runtime

`POST /v1/agent/payment-intents`

Send `Authorization: Bearer aionx_ag_<secret>` and a JSON body:

```json
{
  "idempotencyKey": "agent-run-2026-0001",
  "amount": "1.25",
  "assetCode": "XLM",
  "network": "stellar-testnet",
  "recipient": "<Stellar G... destination>",
  "sourceAddress": "<Stellar G... source>"
}
```

The server derives organization and agent identity from the credential; callers cannot choose another agent ID. The request is evaluated by the existing financial policy engine, including transaction/daily/monthly limits, recipient and network allowlists, emergency freeze, expiry, and distinct human approval. The credential issuer is recorded as the requesting human so that the requester cannot approve their own payment. The audit event records the agent identity.

## Database and CI

Migration: `20261231100000_agent_credentials`.

Automated checks include:
- credential secret returned once and only its digest persisted;
- activation required before use;
- expiry, revocation, agent status and scope enforcement;
- issuer account and organization membership enforcement;
- PostgreSQL issue → activate → authenticate → revoke lifecycle and audit-chain verification;
- API typecheck and the existing governed-payment PostgreSQL integration suite.

## Remaining production gates

- Run CI and fix any failures before considering the change verified.
- Replace process-local rate limiting before scaling beyond one API instance.
- Add operational credential rotation/alerting and independent security review.
- Verify the live Render API deploy only after a reviewed deployment and endpoint smoke tests.
- Keep wallet ownership, human approval, owner signing, Stellar broadcast and Horizon reconciliation as separate, independently tested boundaries.
