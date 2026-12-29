# AION X Phase 4 — Stellar Payment Execution Boundary

**Status:** Provider-neutral contracts and pure validation/verification logic only. This is not a live Stellar integration.

## Scope in this increment

- Stellar Testnet and Mainnet are represented as distinct network identifiers.
- Payment intent contract binds organization, wallet, network, asset code and issuer, exact decimal amount, destination, idempotency key and prior authorization.
- Amount validation rejects zero, negative values, exponent notation and precision beyond Stellar's seven decimal places.
- Payment lifecycle transitions are explicitly constrained; terminal states cannot be reopened.
- Independent ledger evidence is compared against the authorized network, transaction hash, source, destination, asset issuer/code and amount.
- Adapter interface separates transaction submission and evidence retrieval from business logic.

## Required execution sequence

1. Create a payment intent; never treat agent-provided fields as trusted authorization.
2. Resolve organization, wallet and authorization from trusted storage.
3. Re-run policy, freeze, expiry, idempotency and signing-gate checks.
4. Construct and canonically serialize the Stellar transaction using a maintained Stellar SDK.
5. Obtain approval where required.
6. Send the canonical transaction digest to an isolated signing service; never expose secrets to an AI model or ordinary API process.
7. Submit the signed envelope through a network adapter using a stable idempotency/reconciliation strategy.
8. Retrieve transaction evidence independently from the configured Stellar network.
9. Verify the actual source, destination, asset issuer/code, amount, transaction hash, success result and ledger inclusion.
10. Reconcile the internal ledger and append immutable audit evidence.

## Important Stellar asset rule

An asset code such as USDC is not sufficient to identify an issued Stellar asset. The issuer account must also match the configured, validated issuer. Asset availability, issuer status, trustline requirements and supported network must be checked before enabling a payment product. This increment does not validate any live USDC issuer or enable USDC transfers.

## Not implemented

- Stellar SDK dependency or Horizon/RPC client.
- Account loading, sequence-number coordination, fee-bump or transaction construction.
- Key generation, custody, HSM/MPC signing or external wallet signing.
- Network submission, transaction polling or live ledger verification.
- USDC issuer validation, trustline setup, deposit/withdrawal or settlement.
- Database persistence, distributed idempotency locks, reconciliation workers or production observability.

## Release gates

- Select and pin a maintained Stellar SDK and supported network endpoint.
- Validate Stellar account and asset identifiers against trusted network data.
- Implement sequence/nonce coordination and idempotent retry/reconciliation under concurrency.
- Add testnet integration tests with disposable test accounts and no production funds.
- Add signer-side canonical serialization and independent digest recomputation.
- Add replay, timeout, duplicate submission, partial outage and ledger reorganisation/finality handling tests.
- Complete threat modelling, key custody/vendor review, external penetration testing and legal/compliance review.

A passing unit test suite for this increment would validate only local contract logic, not a working or secure live payment service.
