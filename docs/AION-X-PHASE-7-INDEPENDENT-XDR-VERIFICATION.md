# AION X Phase 7 — Independent Stellar XDR Verification

**Status:** SDK-backed, local verification boundary and unit tests. No signer, key custody, signing service, network submission or live payment.

## Scope

This phase adds an independent verification function intended to run inside a future isolated signer immediately before key access. It parses the supplied envelope using the pinned Stellar SDK with the Stellar Testnet network passphrase and permits only one classic issued-asset payment operation.

## Checks performed

- Reject malformed XDR and fee-bump envelopes.
- Parse against the explicit Stellar Testnet passphrase.
- Exact source account, destination, asset code, asset issuer and decimal amount.
- Exactly one operation, and operation type must be `payment`.
- Fee ceiling in stroops using integer arithmetic.
- Required transaction timebounds: maximum time must be in the future and no later than authorization expiry.
- Initial policy rejects all memos until an explicit memo policy is designed.
- Unsigned envelope only; pre-existing signatures are rejected.
- Positive sequence number.

## Important network limitation

The Stellar network passphrase is supplied by the verifier; it is not embedded as a self-describing network label in the transaction envelope. The verifier therefore selects Testnet explicitly and rejects Mainnet authorization metadata. The same XDR bytes can be parsed against different passphrases, producing different transaction hashes. A production signer must obtain the expected network from trusted server-side wallet and authorization records, never from the caller.

## Not implemented

- No real private keys, seed phrases, MPC shares or HSM credentials.
- No signature creation or signer provider implementation.
- No transaction broadcast, Horizon submission or live Testnet transfer.
- No Mainnet support, USDC issuer approval, destination trustline validation or production readiness.

## Mandatory next gates

Before any signer integration: test against a real isolated HSM/MPC provider, bind the parsed transaction hash to the trusted authorization record, atomically consume authorization/idempotency, re-read wallet freeze and policy state immediately before signing, verify approval receipt and separation of duties, and perform threat modelling plus independent security review.

The unit tests construct and parse SDK XDR locally. They do not call Stellar Testnet or prove ledger inclusion.
