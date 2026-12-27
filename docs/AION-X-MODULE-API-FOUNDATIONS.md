# AION X module API foundations

This document describes the API surfaces added on the `feat/aion-x-module-dashboard-shell` candidate branch. All endpoints are authenticated and organisation-scoped through `OrganizationAccessGuard`; callers must send a valid bearer token and the `X-Organization-Id` header for an organisation in which they are a member.

## AION Connect — authenticated API directory

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/connect/catalog` | Return the versioned API endpoint directory and access requirements for the authenticated organisation |

The catalog is derived from the organisation context established by `OrganizationAccessGuard`. It describes the currently evidenced Wallet/identity, Agents, Payments, Treasury, Sentinel and Intelligence endpoints, their access class and intended purpose. It also documents the human-approval and wallet-owner-signing boundaries.

**Important boundary:** this is an authenticated endpoint directory, not a published OpenAPI contract, developer portal, SDK package, self-service API-key manager or webhook delivery service. Those capabilities are explicitly reported as unavailable in the catalog.

## AION Treasury — read-only

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/treasury/summary` | Account counts, journal counts and posted-ledger balances |
| GET | `/v1/treasury/accounts` | Organisation ledger accounts |
| GET | `/v1/treasury/balances` | Per-account debit, credit and normal-side balance totals |
| GET | `/v1/treasury/journals?limit=50` | Recent journals and their entries; limit is 1–100 |

Balance calculation uses entries whose journal status is `POSTED`. Debit-normal accounts calculate debit less credit; credit-normal accounts calculate credit less debit. The query is constrained by the organisation on both account and journal relations.

**Important boundary:** this release does not expose journal creation, posting, reversal, available/reserved wallet balances or a double-entry posting workflow. The summary explicitly reports `ledgerPostingEnabled: false`. These endpoints are a read-only foundation, not a complete treasury product or a claim of reconciled customer funds.

## AION Sentinel — audit evidence

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/sentinel/audit/events?limit=50&beforeSequence=100` | Read organisation audit events, newest first |
| GET | `/v1/sentinel/audit/verify` | Verify the organisation's hash-linked audit chain |

The event limit is bounded to 1–100. `beforeSequence`, when supplied, must be a positive integer. Verification is limited by the existing AuditService to 10,000 events and reports whether the full chain and stored chain head match.

**Important boundary:** these endpoints expose existing audit evidence. They do not constitute a security operations centre, anomaly-detection engine, threat-intelligence feed or independent security certification.

## AION Intelligence — payment overview

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/intelligence/payment-overview` | Organisation-scoped 30-day payment-intent totals, status breakdown and configured policy summary |

The response is based on persisted payment-intent and policy records for the authenticated organisation. Amounts are returned as decimal strings to avoid floating-point rounding. The response includes its UTC reporting window and an evidence note.

**Important boundary:** this is an operational summary of recorded requests and configured policies. It is not an accounting statement, on-chain balance, forecast, risk score, investment analysis or autonomous decision engine.


## AION Commerce — merchant and invoice foundation

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/commerce/merchant` | Read the authenticated organisation's merchant profile |
| POST | `/v1/commerce/merchant` | Create a draft merchant profile (ADMIN) |
| PATCH | `/v1/commerce/merchant/status` | Activate or suspend a merchant profile (ADMIN) |
| POST | `/v1/commerce/invoices` | Create an idempotent draft invoice (OPERATOR) |
| GET | `/v1/commerce/invoices?limit=50` | List organisation invoices |
| POST | `/v1/commerce/invoices/{invoiceId}/issue` | Issue a draft invoice (OPERATOR) |
| POST | `/v1/commerce/invoices/{invoiceId}/void` | Void an invoice (ADMIN) |

Merchant and invoice records are tenant-scoped. A merchant starts in `DRAFT`; invoices cannot be created until the merchant is `ACTIVE`. Invoice totals are calculated server-side from validated line items using decimal arithmetic, not accepted from a client-supplied total. Creation is idempotent per organisation, invoice status changes are audited, and invoice reads/status changes are scoped to the authenticated organisation.

**Important boundary:** this is not yet a checkout, order-management, payment-settlement, refund, tax, dispute or machine-to-machine commerce system. An `ISSUED` invoice is not proof of payment. No invoice status is automatically marked paid and no funds are moved by these endpoints.

## Product status discipline

- Wallet, Pay and Agents: existing implementation, limited to the capabilities described in the demo module directory.
- Connect: partial; an authenticated API directory is now available, while developer portal UX, OpenAPI publication, SDK packages, API-key self-service and webhook management remain unimplemented.
- Sentinel: partial; policy controls and audit evidence exist, while risk intelligence and monitoring remain future work.
- Treasury: partial; read-only account/balance/journal views are now exposed, while validated posting, reversals and full treasury operations remain future work.
- Intelligence: partial; the 30-day payment overview API exists, while forecasting, simulation and a full dashboard remain future work. Commerce remains planned.

## Validation status

The Treasury, Sentinel, Intelligence and Connect services include unit tests for balance arithmetic, organisation-scoped filtering, pagination validation, audit-chain delegation, payment aggregation and catalog capability disclosure. Run `npm run test:treasury`, `npm run test:sentinel`, `npm run test:intelligence` and `npm run test:connect` from inside `apps/api`. CI execution and PostgreSQL integration validation must be confirmed from GitHub Actions for the exact candidate commit.
