# AION X Financial Policy & Transaction Authorization

Status: proposed implementation increment, subject to CI, database integration tests and security review.

## Security invariant
AI agents may propose payment intents. A server-side policy engine evaluates them. Human approval is required above a configured threshold. Only an AUTHORIZED request may be handed to a separately secured signing/execution subsystem. This increment does not sign, broadcast or settle payments.

## Policy model
- Organization-wide default policy or agent-specific override.
- Asset-specific per-transaction, daily and monthly limits.
- Exact recipient and network allowlists. Empty allowlists are rejected.
- Explicit approval threshold; zero means every positive payment requires approval.
- UTC calendar-day and UTC calendar-month usage windows. Organization-wide policy caps aggregate across all agents in that organization; agent-specific policy caps apply to that agent only.
- Pending-approval and authorized requests reserve spending capacity.
- Decimal(36,18) amounts and fixed-point policy evaluation; no floating-point arithmetic.

## Authorization lifecycle
1. Validate idempotency key and payment intent.
2. Verify the agent is ACTIVE and belongs to the authenticated organization.
3. Enforce organization emergency freeze.
4. Resolve agent-specific policy, falling back to organization policy.
5. Evaluate asset limits, usage, recipient and network allowlists.
6. Create PENDING_APPROVAL or AUTHORIZED request.
7. Admin approval/rejection is recorded; requester cannot approve their own payment.
8. A 15-minute expiry limits stale approvals.

## Roles
- OWNER: all policy operations, including unfreezing payments.
- ADMIN: configure policy, approve/reject requests, activate emergency freeze.
- OPERATOR: submit and inspect authorization requests.
- VIEWER: no payment authorization operations.

## Endpoints
- GET/PUT /v1/organizations/current/payment-policies
- GET /v1/organizations/current/payment-control
- POST /v1/organizations/current/payment-control/freeze
- POST /v1/organizations/current/payment-control/unfreeze
- POST /v1/organizations/current/payment-authorizations
- GET /v1/organizations/current/payment-authorizations/:id
- POST /v1/organizations/current/payment-authorizations/:id/decision

All endpoints require an authenticated organization membership. Organization scope comes only from the guard context, not the request body.

## Release gates
- PostgreSQL integration tests for concurrent spending reservations and idempotency races.
- Cross-tenant isolation tests for policies, agents, requests and approvals.
- Atomic expiry/status transitions and replay prevention.
- Request DTO validation, rate limiting and API abuse protection.
- Separate signing/execution service must independently recheck authorization, freeze state, expiry and idempotency before signing.
- Reconcile ledger reservations and release capacity on rejected/expired/cancelled requests.
- Independent threat modelling and security review.

This is an authorization foundation, not a wallet, signing service, live payment rail or production release.
