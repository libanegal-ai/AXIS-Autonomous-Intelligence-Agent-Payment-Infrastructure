# AION X — Tenant Integrity Hardening Plan

Status: Engineering plan only; no database or runtime behavior changed by this document.
Base: `fix/aion-x-horizon-non-inclusion-safety` at `29fef260e505c2f27975c0eab6006f7a199858ab`.

## Why this is required

The current Prisma schema and migrations use independent foreign keys for several tenant-owned records. For example, `PaymentIntent.organizationId` references `Organization.id`, while `PaymentIntent.agentId` independently references `Agent.id`. Those constraints prove that both rows exist, but do not prove that the Agent belongs to the same Organization recorded on the PaymentIntent.

The same structural gap exists for:
- `PaymentPolicy(organizationId, agentId)` → `Agent(organizationId, id)`
- `AgentCredential(organizationId, agentId)` → `Agent(organizationId, id)`
- `PaymentIntent(organizationId, agentId)` → `Agent(organizationId, id)`
- `PaymentIntent(organizationId, policyId)` → `PaymentPolicy(organizationId, id)`
- `PaymentIntent(organizationId, agentId, createdByCredentialId)` → `AgentCredential(organizationId, agentId, id)`

Application-level tenant checks remain necessary, but must not be the only integrity boundary.

## Required implementation

1. Add candidate unique keys on parent tables:
   - `Agent(organizationId, id)`
   - `PaymentPolicy(organizationId, id)`
   - `AgentCredential(organizationId, agentId, id)`
2. Add composite foreign keys for the relationships listed above.
3. Keep existing simple foreign keys temporarily if Prisma relation mapping requires them; remove redundant constraints only after the Prisma schema and migration history are aligned and generated SQL is reviewed.
4. Update `schema.prisma` to model composite relation fields and referenced unique keys. Do not ship a SQL-only schema change that leaves Prisma's declared data model misleading.
5. Add negative integration tests against an isolated PostgreSQL database. A cross-organization or cross-agent reference must fail at the database boundary even if application validation is bypassed.

## Preflight checks before applying constraints

Run these read-only checks against a disposable, isolated PostgreSQL database populated from the complete migration history. Each query must return zero rows before adding the corresponding constraint.

```sql
-- Agent referenced by a policy must belong to the same organization.
SELECT p.id, p."organizationId", p."agentId"
FROM "PaymentPolicy" p
JOIN "Agent" a ON a.id = p."agentId"
WHERE p."organizationId" <> a."organizationId";

-- Agent referenced by a credential must belong to the same organization.
SELECT c.id, c."organizationId", c."agentId"
FROM "AgentCredential" c
JOIN "Agent" a ON a.id = c."agentId"
WHERE c."organizationId" <> a."organizationId";

-- Agent referenced by an intent must belong to the same organization.
SELECT i.id, i."organizationId", i."agentId"
FROM "PaymentIntent" i
JOIN "Agent" a ON a.id = i."agentId"
WHERE i."organizationId" <> a."organizationId";

-- Policy referenced by an intent must belong to the same organization.
SELECT i.id, i."organizationId", i."policyId"
FROM "PaymentIntent" i
JOIN "PaymentPolicy" p ON p.id = i."policyId"
WHERE i."organizationId" <> p."organizationId"
   OR i."agentId" <> p."agentId";

-- Credential attribution must match both the intent organization and agent.
SELECT i.id, i."organizationId", i."agentId", i."createdByCredentialId"
FROM "PaymentIntent" i
JOIN "AgentCredential" c ON c.id = i."createdByCredentialId"
WHERE i."organizationId" <> c."organizationId"
   OR i."agentId" <> c."agentId";
```

Also verify that proposed parent unique keys have no duplicates (the UUID primary key makes duplicates unlikely, but the exact composite key must still be checked) and inspect all rows returned by the preflight queries. Do not auto-correct or delete production data.

## Test requirements

- Valid same-tenant policy, agent, credential and intent rows insert successfully.
- Cross-tenant Agent reference is rejected by PostgreSQL.
- Cross-tenant PaymentPolicy reference is rejected by PostgreSQL.
- Credential from another organization is rejected.
- Credential for another Agent in the same organization is rejected.
- A null `createdByCredentialId` remains valid for human-originated intents.
- Deleting or updating parent rows preserves the intended RESTRICT/CASCADE semantics.
- Prisma migration replay from an empty database succeeds in chronological order.
- `prisma validate`, generated-client checks, API tests and full CI pass.

## Safe rollout

1. Create a clean disposable PostgreSQL instance; never point this work at production or another project's database.
2. Replay every migration from the repository in order.
3. Run the preflight queries and capture their results.
4. Implement the Prisma schema and additive migration on a dedicated branch.
5. Run migration replay, schema diff, negative PostgreSQL integration tests and all CI workflows.
6. Request independent review of the SQL and tenant-isolation tests.
7. Only after approval, plan a separately authorized deployment. This document does not authorize production migration or release.

## Explicit non-claims

This plan is not evidence that the constraints have been implemented, that migration replay has passed, or that the platform is production-ready. No production database was accessed or changed.
