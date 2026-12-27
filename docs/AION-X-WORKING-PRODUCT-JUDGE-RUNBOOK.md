# AION X — Working Product Judge Runbook

**Current implementation candidate:** `546654937adccb842a1fe7b3c9fe01751b7e3d93` on `feat/aion-x-module-dashboard-shell`.  
**Related PR:** [#48](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/pull/48), open and Draft, based on the agent-identity PR stack.  
**Network:** Stellar Testnet only.  
**Evidence discipline:** this runbook describes implemented candidate behaviour and repeatable judge checks. It does not claim autonomous signing, custody, production release, security certification or independent audit.

## 1. What the working demo is intended to prove

AION X provides a constrained agent-to-payment request workflow:

1. An OWNER/ADMIN creates an organisation-scoped agent; new agents start PAUSED.
2. An OWNER/ADMIN explicitly grants `payments:intents:create` to the agent, activates it, and issues a short-lived credential with that fixed scope.
3. The credential is shown once; only its hash is persisted. Credential listing returns metadata only.
4. The agent credential authenticates an agent-originated payment-intent request bound to the correct organisation and agent.
5. The API checks credential status/expiry, agent status, sponsor membership, organisation binding, rate limits, idempotency and payment policy.
6. The sponsor/requester cannot approve the same payment. A different eligible human must approve.
7. The linked wallet owner reviews and signs the exact transaction locally.
8. The browser reserves the exact signed transaction hash through the API before broadcasting that same signed transaction.
9. The API independently checks the transaction and matching payment operation through Stellar Testnet Horizon.
10. The UI shows CONFIRMED only after successful reconciliation, with transaction hash and ledger receipt.

**Authority boundary:** the agent can create payment intents only. It cannot approve, link wallets, sign, broadcast, reconcile or access wallet private keys. The human wallet owner performs the signature. A Testnet transaction is not a real-money payment.

## 2. Judge demonstration preparation

Use a dedicated disposable PostgreSQL database, non-production organisation and disposable Stellar Testnet accounts. Do not use production credentials, a production wallet, seed phrases or real funds.

Before the walkthrough:

- Record the exact candidate SHA and UTC time.
- Confirm API and browser demo are built from the same candidate commit.
- Configure the API for Stellar Testnet and an isolated disposable database.
- Prepare an OWNER/ADMIN account, a separate approver account and a wallet-linked signing user.
- Prepare a policy that allows the demonstration amount and requires distinct approvals.
- Ensure the Testnet wallet has enough test XLM for the payment and network fee.
- Keep passwords, MFA codes, tokens, private keys, seed phrases and recovery material off-screen and out of evidence.

## 3. Live walkthrough

| Step | Judge action | Expected observable result |
|---|---|---|
| 1 | Sign in as OWNER/ADMIN and select the organisation | Organisation context and policy load |
| 2 | Create an agent | API creates it in PAUSED state |
| 3 | Grant `payments:intents:create`, then activate the agent | Permission grant and status change are persisted and audited |
| 4 | Issue an agent credential | Secret is shown once; token is short-lived and scoped |
| 5 | List credentials | Metadata appears; secret token is never returned |
| 6 | Submit an agent-originated payment intent | Intent is attributed to the agent and sponsoring user |
| 7 | Try a wrong-organisation/agent, paused or revoked credential | Request is rejected |
| 8 | Try expired or rate-limited credential, if safely prepared | Request is rejected |
| 9 | Try an over-policy-limit payment | API rejects the request |
| 10 | Try sponsor/requester self-approval | API rejects the action |
| 11 | Sign in as a different eligible approver | Approval is recorded; threshold is enforced |
| 12 | Link the wallet owner’s Testnet address with SEP-53 | Public address is verified and linked |
| 13 | Review and sign the approved intent in the wallet | Human explicitly signs locally |
| 14 | Observe submission | Exact signed hash is reserved before broadcast |
| 15 | Observe reconciliation | API checks the transaction and matching payment operation via Horizon |
| 16 | Inspect receipt and explorer | UI shows CONFIRMED only after reconciliation; explorer shows the same hash and ledger |
| 17 | Revoke the credential and retry | Further agent request using that credential is rejected |

### Negative-path checks

Where time permits, demonstrate without broadcasting unintended payments:

- Wrong organisation or wrong agent binding is rejected.
- Paused or revoked agent cannot create intents.
- Expired or revoked credentials are rejected.
- Credential rate limit is enforced.
- Policy cap blocks an over-limit intent.
- Sponsor/requester self-approval is denied.
- An unapproved intent cannot be signed/submitted.
- A different transaction hash cannot replace the hash reserved for the intent.
- A failed or mismatched Horizon transaction is not marked CONFIRMED.

Do not create a second payment to recover an ambiguous broadcast. Check the already-reserved hash and retry reconciliation for that same hash.

## 4. Automated evidence

The application candidate `546654937adccb842a1fe7b3c9fe01751b7e3d93` passed the following exact-head GitHub Actions workflows:

- [AION X demo build — run 52183113684](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113684).
- [AION X API identity checks — run 52183113678](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113678).
- [AION X Validation — run 52183113660](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113660).

The validation workflow includes Prisma validation/client generation, isolated PostgreSQL migrations and schema diff, API build/typecheck, identity and wallet-link tests, payment unit and PostgreSQL integration tests, agent permission tests, Treasury/Sentinel/Intelligence/Connect/Commerce unit tests, wallet-link PostgreSQL integration tests, staging Docker image build, and temporary Docker staging runtime health/migration checks.

The documentation-only commits that follow this application candidate must have their own exact-head checks verified before describing those commits as green. CI uses isolated test infrastructure and does not prove live mobile compatibility, an independently witnessed Testnet payment, external security review or customer demand.

## 5. Published Stellar Testnet transaction evidence

The consolidated register records six distinct successful Testnet transaction hashes. Five known amounts total 32 XLM; one amount was not supplied. A seventh transfer and the reported 73 XLM balance difference are not reconciled in the reviewed transaction-level evidence and must not be claimed as verified totals.

Historical transfers show successful Testnet payments. They do not prove that AION X initiated them through the governed agent workflow. For that claim, retain the same agent ID, intent ID, policy decision, distinct approval records, wallet signature, hash reservation and reconciliation receipt.

## 6. Evidence to retain during judging

For each live governed-payment run, retain:

- Date/time UTC and exact AION X commit SHA.
- Frontend and API build identifiers and environment labels.
- Test account public addresses only.
- Sanitized agent ID, intent ID and policy settings.
- Evidence of separate approval identities without exposing personal data.
- Wallet confirmation that the signer explicitly approved the transaction.
- Transaction hash, destination, amount and ledger from Stellar Horizon.
- AION X status showing independent reconciliation as CONFIRMED.
- Sanitized screenshots or a short recording.
- Any failures, retries or unsupported device/browser combinations.

Never capture or publish seed phrases, private keys, QR pairing secrets, passwords, MFA codes, access tokens or raw authorization headers.

## 7. Device compatibility evidence

A successful CI build is not a device test. Record the exact device model, OS, browser, wallet name/version, application commit and result for:

- Desktop wallet connection, rejection, signing and reconnect.
- iPhone WalletConnect pairing, approval and return-to-app.
- Background/resume and session restoration.
- Wallet account switching and identity re-verification.
- User cancellation, timeout and failed connection recovery.

Mark unsupported combinations NOT SUPPORTED rather than PASS. A witnessed test needs a timestamp and sanitized evidence.

## 8. Remaining release and judging gates

- [ ] Clean-clone walkthrough by a person other than the implementer.
- [ ] One witnessed agent-originated Testnet payment linked end-to-end to intent, policy, separate approval, wallet signature, hash reservation and Horizon reconciliation.
- [ ] Desktop wallet compatibility evidence.
- [ ] Mobile WalletConnect return-to-app evidence.
- [ ] Five genuine customer discovery interviews with permissioned notes.
- [ ] At least one observed usability session or pilot with measured outcomes.
- [ ] Independent security review against an exact commit SHA.
- [ ] Critical/High findings remediated and retested.
- [ ] Final PR stack reviewed in dependency order and exact final-head CI green.

See [Full Orbit Judge Guide](FULL-ORBIT-JUDGE-GUIDE.md), [98-Point Judge Execution Plan](AION-X-98-POINT-EXECUTION-PLAN.md), and [Market Fit and Pilot Validation Plan](MARKET-FIT-AND-PILOT-PLAN.md).

**Current scope:** Stellar Testnet and native XLM only. No autonomous signing, Mainnet, custody, production readiness, security certification or independent audit is claimed.


## Latest exact-head evidence update (28 December 2026)

The current candidate is `546654937adccb842a1fe7b3c9fe01751b7e3d93` on `feat/aion-x-module-dashboard-shell` (PR #48). All three workflows on this exact SHA completed successfully:

- [AION X demo build — run 52183113684](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113684).
- [AION X API identity checks — run 52183113678](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113678).
- [AION X Validation — run 52183113660](https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure/actions/runs/52183113660).

These results establish automated checks for this exact candidate only. They do not establish a witnessed agent-originated Testnet payment, live desktop/mobile wallet compatibility, customer/pilot validation, or independent security review. PR #48 remains Draft and unmerged pending the previously defined release gates.
