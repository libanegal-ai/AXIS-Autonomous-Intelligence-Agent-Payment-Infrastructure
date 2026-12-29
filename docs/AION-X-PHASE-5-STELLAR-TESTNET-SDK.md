# AION X Phase 5 — Stellar Testnet SDK Foundation

**Status:** Testnet-only SDK dependency, public account read and unsigned transaction construction. No signing or submission.

## SDK selection

This increment pins the official JavaScript SDK package `@stellar/stellar-sdk@17.5.0`. The SDK supports Horizon REST and Soroban RPC. AION X uses Horizon for classic account/payment operations in this phase; Soroban contract calls are out of scope.

## Implemented

- Explicit Testnet Horizon endpoint: `https://horizon-testnet.stellar.org`.
- Public account snapshot (account ID, sequence and balances).
- Stellar public-key format validation through the SDK.
- Testnet-only issued-asset payment transaction construction.
- Issued assets are identified by both asset code and issuer public key.
- Returns transaction hash and unsigned envelope XDR.
- No signing key, seed phrase, private key, custody secret or HSM/MPC material is accepted by this module.
- Unit tests construct a real SDK transaction against a mocked account response; they do not call the public network.

## Strict safety boundary

- Mainnet network is rejected.
- The module does not call Friendbot, submit transactions, create accounts, create trustlines, sign envelopes or broadcast payments.
- The unsigned XDR is a transaction proposal, not evidence of payment.
- Transaction hash from a locally built unsigned transaction is not a confirmed on-ledger payment hash.
- No real USDC issuer is configured or endorsed. Asset issuer must be independently validated before any future enablement.

## Required before a real Testnet payment

1. Implement trusted authorization retrieval and final signing-gate recheck.
2. Add a separate signing adapter using a selected, assessed custody/HSM/MPC provider or external wallet approval.
3. Add signer-side parsing and independent verification of XDR against immutable authorization fields.
4. Add atomic sequence coordination, fee policy, timeout, duplicate submission handling and reconciliation.
5. Add controlled Testnet funding and destination trustline setup using disposable test accounts only.
6. Add network integration tests, fault injection and end-to-end verification.
7. Review logs, telemetry and exception handling to ensure XDR or identifiers do not leak secrets.

## Not implemented

- Live Horizon network request test in CI.
- Wallet creation or secret key handling.
- Transaction signing, submission or broadcasting.
- USDC issuer allowlisting, trustline provisioning or settlement.
- Production deployment, mainnet configuration or custody.

## Release statement

This phase is an SDK-backed Testnet transaction-construction foundation. It is not a functioning wallet, signer, payment processor or production-ready financial service.
