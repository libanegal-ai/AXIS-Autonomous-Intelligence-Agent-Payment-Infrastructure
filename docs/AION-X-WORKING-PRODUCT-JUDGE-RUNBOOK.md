# AION X — Working Product Judge Runbook

**Purpose:** Reproducible walkthrough for judges evaluating the implemented AION X governed-payment demo.
**Implementation candidate baseline:** PR #43 head `388600b4670ecc0bb5cba11508a6d266b81cd3a3`, stacked on PRs #38 and #41. PR #43 remains open and Draft; this is not a merged or production release.
**Network:** Stellar Testnet only.
**Evidence discipline:** This runbook describes the implemented candidate and the checks a judge can repeat. It does not claim a production release, autonomous AI signing, security certification or independent audit.

## 1. What the working demo is intended to prove

AION X places an organization-controlled authorization workflow between a payment requester and a human-controlled Stellar wallet:

1. An authenticated user creates a native-XLM Testnet payment intent.
2. The API checks the organization's enabled payment policy, per-payment cap, daily reservation, expiry and idempotency.
3. Distinct authorized human users approve the request. The requester cannot approve their own request.
4. A user with a verified wallet linked to their own account reviews and signs the transaction in that wallet.
5. The browser checks that the signed transaction matches the approved source, destination, amount, native asset, network and fee ceiling.
6. Before broadcast, the exact signed transaction hash is durably reserved through the API.
7. The browser broadcasts that same signed transaction to Stellar Testnet.
8. The API independently checks the transaction and payment operation through Stellar Testnet Horizon before marking the intent confirmed.
9. The UI displays the verified transaction hash and ledger receipt.

**Important boundary:** The AI agent and AION X API do not receive private keys and do not sign autonomously. A human wallet owner performs the signature. A Testnet transaction is not a real-money payment.

## 2. Judge demonstration sequence

Use a disposable Testnet account and a non-production AION X organization. Do not use production credentials, a production wallet, seed phrases or real funds.

### Before the live demo

- Confirm the API and browser demo are built from the same reviewed commit.
- Confirm the API uses an isolated disposable PostgreSQL database.
- Confirm the API is configured for Stellar Testnet.
- Prepare an organization with an enabled XLM Testnet policy.
- Prepare separate requester and approver accounts. Configure the policy to require two distinct approvals if demonstrating the two-approver path.
- Link the intended signing wallet to the account that will perform the signing.
- Ensure the Testnet wallet has enough test XLM for the payment and network fee.
- Keep passwords, MFA codes, access tokens, private keys, seed phrases and recovery material off-screen and out of all evidence.

### Live walkthrough

| Step | Judge action | Expected observable result |
|---|---|---|
| 1 | Authenticate as requester | API authenticates and displays the user's organization membership |
| 2 | Select the organization | Organization-scoped policy and payment queue load |
| 3 | Authenticate as an OWNER/ADMIN and configure policy, if needed | XLM Testnet per-transaction cap, daily cap and approval count are saved by the API |
| 4 | Connect a Testnet wallet and verify/link it to the requester | Public address is shown; wallet identity is linked to the account |
| 5 | Enter a recipient and amount, then create the payment request | API creates a payment intent or rejects it against policy |
| 6 | Attempt requester self-approval | API rejects the action |
| 7 | Sign in as a different authorized approver and approve | Approval is recorded; intent remains pending until required distinct approvals are reached |
| 8 | Sign in as the wallet-linked signing user and inspect the request | Only an approved intent offers the signing action |
| 9 | Review and approve in the wallet | Wallet signs locally; AION X never receives the private key |
| 10 | Observe submission | API records the exact signed transaction hash before the browser broadcasts that same envelope |
| 11 | Observe reconciliation | API checks the transaction and operation against Stellar Testnet Horizon |
| 12 | Inspect the receipt | UI shows CONFIRMED only after Horizon verification, with hash and ledger |

### Negative-path demonstrations

Where time permits, demonstrate these safely without broadcasting an unintended payment:

- Requester self-approval is denied.
- A payment above the policy cap is denied.
- An unapproved intent cannot be signed and submitted.
- A rejected wallet signature does not become a confirmed payment.
- Replaying the same submission hash is idempotent.
- Trying to reserve a different hash for the same intent is rejected.
- A transaction not yet visible on Horizon remains unconfirmed and can be reconciled again.
- A chain transaction whose source, destination, amount, asset, memo or success state does not match the approved intent is not marked confirmed.

Do not create a second payment or sign a different transaction to recover an ambiguous broadcast. First check the already-reserved hash on Horizon. The current implementation intentionally favours duplicate-payment prevention over automatic retry.

## 3. Automated evidence available on the implementation baseline

The following GitHub Actions workflows completed successfully on PR #43 head commit `388600b4670ecc0bb5cba11508a6d266b81cd3a3`:

- API validation: Prisma validation/generation, isolated PostgreSQL migrations, schema diff, API build and typecheck, identity/wallet-link tests, payment unit and PostgreSQL integration tests.
- Demo TypeScript/Vite production build.
- API identity security checks.

The payment PostgreSQL integration test covers policy enforcement, idempotent intent creation, exact XLM decimal precision, requester self-approval denial, two distinct approvals, verified-wallet submission recording, same-hash replay, different-hash rejection, Horizon reconciliation and audit-chain verification.

**CI boundary:** These tests use an isolated CI PostgreSQL database and mocked Horizon responses for the payment integration test. They do not, by themselves, prove a live governed payment, live mobile return-to-app behaviour, broadcast-timeout recovery or an independent security review.

## 4. Published Stellar Testnet transaction evidence

The consolidated register is maintained in [AION-X-TESTNET-EVIDENCE.md](AION-X-TESTNET-EVIDENCE.md). It currently itemises **six distinct successful Testnet transaction hashes**, with five known amounts totalling **32 XLM**, one transaction amount not supplied, and recorded fees of **0.00006 XLM**. Each hash has a direct Stellar Expert or Horizon explorer link.

The project owner reports seven successful payments. The seventh hash and transaction details are not present in the evidence reviewed for this runbook and must be appended when supplied; the runbook does not invent missing evidence. The reported 73 XLM balance difference is an owner-reported aggregate, not a reconciled transaction ledger.

**Evidence boundary:** The six records demonstrate successful Stellar Testnet transfers as shown in the supplied/repository explorer summaries. They are not, by themselves, proof that AION X initiated the transfers through its governed workflow. For a governed-payment claim, retain the linked intent, policy, two distinct approvals, wallet signature, pre-broadcast hash reservation, matching Horizon transaction/operation and AION X reconciliation receipt for the same transaction.

## 5. Evidence to retain during judging

For each live governed-payment run, retain:

- Date/time UTC and the exact AION X commit SHA.
- Frontend build and API environment identifiers.
- Test account public addresses only.
- Sanitized payment intent ID and policy settings.
- Evidence of distinct approval identities without exposing personal information.
- Wallet/network confirmation that the signer explicitly approved the transaction.
- Transaction hash, amount, destination and ledger from Stellar Horizon.
- AION X API status showing independent reconciliation as CONFIRMED.
- Sanitized screenshots or a short recording of the workflow.
- Any failures, retries or unsupported device/browser combinations, recorded honestly.

Never capture or publish seed phrases, private keys, QR pairing secrets, passwords, MFA codes, access tokens or raw authorization headers.

## 6. Device compatibility evidence

A project owner has reported ten WalletConnect connections on iPhone and successful use of the demo on iPhone. Treat this as owner-reported test history, not as a complete device/browser compatibility matrix.

For a judge-verifiable device result, record the exact device model, OS, browser, wallet name/version, app commit and outcome for:

- Wallet connection and rejection.
- Mobile return-to-app after WalletConnect.
- Background/resume and session restoration.
- Wallet identity proof and account switching.
- Transaction preview, explicit signature and rejection.
- Desktop browser/wallet extension compatibility.

Mark untested combinations as NOT TESTED; do not infer PASS from a successful connection count alone.

## 7. Current release limitations

- The governed payment candidate is Testnet-only and supports native XLM only.
- Wallet signing remains a separate human action; autonomous AI signing and server-side custody are not implemented.
- Live end-to-end execution of the complete governed flow must be recorded on the exact demo/API build used for judging.
- Independent security review remains outstanding.
- The current pre-broadcast reservation flow can require manual recovery after a definitively rejected broadcast; check the reserved hash on Horizon before any recovery.
- Open Draft pull requests are not merged or production-released.
- No production deployment, production database migration, certification or regulatory approval is claimed.

## 8. Judge-facing success criterion

A judge should be able to observe a fresh payment intent being constrained by server policy, approved by the required distinct humans, signed in a human-controlled wallet, submitted only after its exact hash is reserved, and independently confirmed against Stellar Testnet Horizon. The final receipt must match the approved intent. If any stage cannot be demonstrated, report it as NOT DEMONSTRATED rather than claiming it is complete.
