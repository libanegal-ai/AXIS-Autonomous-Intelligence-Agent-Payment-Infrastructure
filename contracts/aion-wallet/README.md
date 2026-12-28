# AION X — Agent Wallet with Policy-Enforced Limits (Stellar Testnet)

The Soroban policy wallet is designed so the owner controls the policy while the agent can transfer native XLM only to approved merchants and only within a daily UTC spending limit. The owner can change the limit, freeze the wallet, and withdraw the remaining balance.

## Local development

From this directory:

```bash
cargo test
stellar contract build
```

The contract uses 7-decimal Stellar asset units: `100000000` stroops represents 10 XLM.

## Testnet proof workflow

The repository workflow at `.github/workflows/aion-testnet.yml` runs on pushes affecting `contracts/**` or can be started manually from GitHub Actions. It:

1. Runs the Soroban Rust unit tests.
2. Builds the contract WASM.
3. Creates funded Testnet identities for the owner, agent, approved merchant and unapproved merchant.
4. Deploys the policy wallet and funds it with native XLM.
5. Demonstrates an allowed payment.
6. Demonstrates rejection of an unapproved merchant and a payment exceeding the daily limit.
7. Uploads the command output as the `testnet-proof` workflow artifact.

A successful workflow run and its artifact are the evidence for Testnet deployment and policy behavior. Until that run succeeds, do not claim the contract has been deployed or that the Testnet proof is complete.

## Scope and limitations

- Stellar Testnet and native XLM only.
- Owner authorization controls merchant allowlisting, spending limit, freeze and withdrawal.
- The agent can call the payment method but cannot change policy or withdraw.
- No x402/MPP integration or web dashboard is included in this contract package.
- This contract has not received an independent security audit and is not production-ready.
