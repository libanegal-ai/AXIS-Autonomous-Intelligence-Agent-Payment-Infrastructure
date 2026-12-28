# AION X — agent wallet with real limits (Stellar Testnet)
Owner sets the policy; the AI agent can only pay approved merchants within a daily (UTC) limit. Owner can freeze and withdraw.

## Run
    cargo test
    stellar contract build
    stellar keys generate owner --network testnet --fund
    stellar keys generate agent --network testnet --fund
    stellar contract deploy --wasm target/wasm32v1-none/release/aion_x_wallet.wasm \
      --source owner --network testnet -- \
      --owner owner --agent agent --token <TOKEN_CONTRACT_ID> --limit 100000000

Then: send tokens to the contract, `set_merchant`, and call `pay` with `--source agent`.
Amounts use 7 decimals (100000000 = 10 units).

## Status
Unit test passes locally. Not yet deployed. No x402/MPP integration or web dashboard yet. Not audited.
