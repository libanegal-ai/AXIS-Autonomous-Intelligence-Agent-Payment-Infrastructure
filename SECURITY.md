# AION X Security Policy

## Supported scope

AION X is a Stellar Testnet demonstration. The supported security-review scope includes:

- `apps/api/`: authentication, MFA, organization authorization, agent credentials, spending policies, approval separation, wallet-link challenges, audit events and payment authorization.
- `apps/demo/`: browser session handling, API communication, wallet connection and transaction review.
- `apps/api/prisma/`: PostgreSQL schema, migrations and database-enforced audit protections.
- `.github/workflows/`: CI permissions, dependency installation and automated security/quality gates.

Mainnet custody, production financial services, x402/MPP settlement, Soroban smart-account execution and cross-chain settlement are not claimed as implemented or supported.

## Reporting a vulnerability

Please do not publish exploitable vulnerability details in a public issue or pull request.

Use GitHub's private vulnerability reporting feature for this repository when it is enabled. If private reporting is unavailable, contact the repository maintainers privately before disclosure and include:

- affected component and commit/branch;
- concise impact description;
- minimal reproduction steps or proof of concept;
- relevant logs with credentials, personal data, wallet secrets and tokens removed;
- suggested mitigation, if known.

Do not include passwords, MFA codes, session cookies, API credentials, bootstrap secrets, seed phrases or private keys in a report.

## Handling expectations

Maintainers should acknowledge receipt, reproduce the issue in an isolated non-production environment, assess severity and affected versions, prepare a minimal fix, add a regression test, and publish a remediation note after a fix is available. Do not test against production users, production databases or live funds without explicit authorization.

## Security boundaries

- Agent credentials must not approve, sign, broadcast, reconcile or access wallet private keys.
- A payment requester must not satisfy a distinct-approver requirement for their own request.
- Wallet-owner signing must remain explicit and external to the API process.
- Stellar Horizon verification must be independent of the agent's assertion.
- Secrets must be supplied through deployment secret management and must never be committed.
- Testnet evidence is not proof of Mainnet or production readiness.

## Audit and certification status

A passing automated workflow is evidence of repeatable checks, not a penetration test, independent security audit, formal verification, regulatory approval or production certification. Any external review must be recorded with reviewer identity/organization, date, commit SHA, scope, findings, remediation status and signed or otherwise attributable approval. Until that evidence exists, independent security review remains open.
