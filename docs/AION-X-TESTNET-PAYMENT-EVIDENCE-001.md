# AION X — Stellar Testnet Payment Evidence

**Evidence record:** AION-X-TESTNET-PROOF-001  
**Recorded:** 26 December 2026  
**Network:** Stellar Testnet  
**Asset:** Native XLM  
**Status:** User-reported transaction; external explorer link supplied for independent inspection.

## Transaction

| Field | Value |
|---|---|
| Amount | 10 XLM |
| Source | `GAVZAL2GD6XSSQ6LCYNACHQDTFSZPAMHOVY6VN7XN4TXE2MD6SJAUQFL` |
| Destination | `GAEZFJEZKUGCDRQWXIZGZ4FMLCSYQ2CQDCNDRSH2KBE34X4HHUSAEGCQ` |
| Ledger | `6447384` |
| Fee | `0.00001 XLM` |
| Transaction hash | `d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099` |

## Independent inspection

- [Open transaction in Stellar Expert Testnet Explorer](https://stellar.expert/explorer/testnet/tx/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099)
- [Open transaction through Stellar Testnet Horizon](https://horizon-testnet.stellar.org/transactions/d60b7eb73a8367064ad5379c21c0c367ade48475f73e842cba0d08ed509d5099)

## Evidence and scope discipline

The project owner/user reports that they initiated this transfer from their wallet and supplied the transaction fields above. The links expose the transaction for independent inspection. This repository update records the supplied evidence; it does **not** itself constitute a successful Horizon API read-back performed by the AION X backend.

This is a manual wallet-to-wallet Testnet transfer. It demonstrates a Testnet transaction claim, but does not by itself prove that the AION X agent policy, authorization, signing coordinator, or backend reconciliation path executed the payment. The current demo still requires a separate end-to-end run to bind a verified transaction to an AION X payment authorization.

No Mainnet funds are involved. Never publish secret keys, seed phrases, recovery codes, or wallet credentials.
