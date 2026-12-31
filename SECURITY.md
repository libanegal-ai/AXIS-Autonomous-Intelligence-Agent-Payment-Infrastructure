# AION X Security and Code Quality

**Scope:** Stellar Testnet, native XLM, non-custodial wallet-owner signing.  
**Status:** Engineering security notes; **not** an independent security audit, penetration test, certification, or production-readiness statement.

## Security invariants

1. Agent credentials are least-privilege credentials for creating payment intents. They must not approve, sign, broadcast, reconcile, link wallets, or access private keys.
2. A requester must not approve their own payment request. Where policy requires approval, the approver must be a distinct authorized human.
3. The wallet owner retains signing authority. The API must not receive or store wallet private keys.
4. Payment intent data, policy decisions, approval identity, signed XDR, transaction hash, Horizon result, and reconciliation must remain linked by durable identifiers and auditable records.
5. Policy checks and limit reservations must be atomic with the relevant database writes. Idempotency must prevent duplicate execution caused by retries.
6. Production configuration must fail closed when required canonical wallet-link origin or cryptographic configuration is absent or invalid.
7. Secrets must never be committed, logged, placed in issue comments, or included in judge evidence. Use environment variables or a managed secret store.

## Trust boundaries and principal threats

| Boundary | Threat | Required control / evidence |
|---|---|---|
| Agent → API | Stolen or over-privileged credential | Short-lived, revocable credential; scoped permissions; rate limiting; credential tests |
| User → API | Session theft, brute force, MFA bypass | Secure session handling, password hashing, MFA, rate limits, negative tests |
| Organization boundary | Cross-tenant data access | Organization-scoped authorization on every read/write; cross-tenant regression tests |
| Requester → approver | Self-approval or role escalation | Distinct-actor enforcement and authorization tests |
| API → database | Partial writes, replay, race conditions | Transactions, unique idempotency constraints, atomic reservations, PostgreSQL integration tests |
| API → wallet | API impersonates wallet owner or alters transaction | SEP-53 ownership proof, fail-closed domain validation, independent XDR verification; wallet owner signs |
| API → Stellar/Horizon | False success, wrong network, duplicate submission | Testnet network pinning, Horizon lookup, hash/operation verification, reconciliation tests |
| Audit trail | Tampering, deletion, gaps | Append-only database controls, hash-chain verification, transactional audit writes |

## Required local validation

Run from `apps/api` with a disposable PostgreSQL database and a local-only MFA key:

```bash
npm ci
export DATABASE_URL="postgresql://ci:ci@localhost:5432/aion_x_ci?schema=public"
export MFA_ENCRYPTION_KEY="$(openssl rand -base64 32)"
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run typecheck
npm run build
npm run test:identity
npm run test:agent-credentials
npm run test:wallet-links
npm run test:policy
npm run test:wallet
npm run test:stellar
npm run test:signing
npm run test:xdr
npm run test:custody
npm run test:integration
npm audit --audit-level=high
```

Run demo checks from `apps/demo`:

```bash
npm ci
npm run build
npm audit --audit-level=high
```

Never point these commands at a shared or production database. Never place real secrets in shell history, CI logs, commits, or this document.

## Release checklist

- [ ] CI passes on the exact commit proposed for release.
- [ ] PostgreSQL migrations apply cleanly to a fresh disposable database.
- [ ] Authentication, MFA, RBAC, cross-tenant isolation, credential revocation, expiry and rate limiting have negative tests.
- [ ] Agent credentials cannot approve, sign, broadcast, reconcile, link wallets or access keys.
- [ ] Requester self-approval is rejected and distinct approval is tested.
- [ ] Policy limit reservation, idempotency and audit writes are tested under failure/rollback conditions.
- [ ] Wallet-link challenge expiry, one-time consumption, origin binding and replay rejection are tested.
- [ ] XDR verification rejects wrong network, wrong source, wrong destination, wrong asset/amount and altered envelope.
- [ ] Horizon reconciliation handles duplicate events, missing records and unsuccessful transactions safely.
- [ ] No secrets or production customer data appear in repository history, logs, CI artifacts or evidence.
- [ ] A clean-clone judge walkthrough demonstrates the claimed workflow without mocks.
- [ ] Desktop and mobile wallet return-to-app flows are witnessed on supported devices.
- [ ] Independent security reviewer records scope, commit SHA, findings, severity, remediation and retest outcome.

## Known limitations / independent review

A passing automated test suite and dependency audit are useful evidence, but they do not establish the absence of vulnerabilities. A qualified independent reviewer must inspect the exact release commit and report findings. Until that report is completed and material findings are remediated and retested, the independent security review remains an open release gate.

The project currently claims Stellar Testnet and native XLM only. No Mainnet custody, customer validation, regulatory approval, certification, or production readiness is claimed.
