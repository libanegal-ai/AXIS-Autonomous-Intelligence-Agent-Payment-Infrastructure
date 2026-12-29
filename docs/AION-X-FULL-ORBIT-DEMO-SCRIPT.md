# AION X — Stellar Hacks: Full Orbit Demo Script

**Product:** AION X — Autonomous Agent Payment Guard for Stellar  
**Demo environment:** Stellar Testnet · native XLM · Varial wallet  
**Target duration:** 2 minutes 15 seconds

## One-sentence pitch

AION X gives AI agents a controlled way to request blockchain payments: an organization policy authorizes the exact intent, a human reviews the transaction in their own wallet, and independent ledger evidence confirms what actually happened.

## What the demo proves

1. A payment intent is constrained to a specific source wallet, destination, amount and Stellar Testnet network.
2. When the AION X API is connected, the backend checks the organization, active agent, emergency freeze, spending policy, recipient/network allowlists, limits and approval threshold.
3. The user signs the exact transaction in Varial. AION X never asks for the secret key.
4. Before broadcast, the browser checks that the returned signed XDR still matches the original source, destination, amount, native asset, network and fee constraints.
5. After submission, the app reads the transaction and operation back from Horizon and compares the result with the requested intent.

## Presenter script

### 0:00–0:20 — The problem

“AI agents are becoming capable of taking actions, but payment authority should not be the same thing as model access. If an agent can freely use a wallet, one prompt injection or software bug can become a financial loss. AION X separates the agent's request from the authority to execute.”

### 0:20–0:45 — The control layer

“Here is a procurement-agent payment request. The organization can connect its AION X API. The backend authenticates the operator and applies organization policy: active agent, spending limits, recipient allowlist, network restrictions, emergency freeze and approval threshold. The request is bound to the connected source wallet address.”

If the API is not configured, say clearly: “This is the local demonstration fallback; it is not server-side policy enforcement.”

### 0:45–1:15 — Human-controlled signing

“Now the transaction is constructed for Stellar Testnet. AION X does not possess the wallet secret. Varial displays the transaction to the user. The user can inspect and reject it. Only the wallet signs.”

Show the Varial approval screen. Never reveal, paste, record or request a secret key or recovery phrase.

### 1:15–1:45 — Exact transaction checks

“Before submitting, AION X checks the signed envelope again. If the source, destination, amount, asset, network, fee or transaction hash differs from the original unsigned intent, the app stops. It does not broadcast a mismatched transaction.”

### 1:45–2:15 — Independent evidence

“After submission, we do not trust the button click or the wallet response as proof. We query Stellar Horizon independently, verify the successful transaction and payment operation, and only then show the transaction hash, ledger and explorer link.”

Open the explorer link only if a real transaction has been confirmed during the live rehearsal.

## Pre-demo checklist

- [ ] Use a clean browser profile with the Varial extension installed.
- [ ] Set Varial to **Stellar Testnet**, not Mainnet.
- [ ] Use a Testnet source account funded with test XLM.
- [ ] Use a valid destination public address that you control or have permission to use.
- [ ] Keep the payment small (for example, 0.1 XLM) and below the configured policy threshold.
- [ ] Run `cd apps/demo && npm install && npm run dev`.
- [ ] If showing the API path, start PostgreSQL and the API, apply the Prisma migration, generate Prisma Client, configure the exact `CORS_ORIGINS`, and prepare an active user, organization, active agent and XLM policy.
- [ ] Test one successful payment and one rejected/blocked case before recording.
- [ ] Confirm the transaction and payment operation independently on Horizon.
- [ ] Record a backup demo only after a successful rehearsal; label any prerecorded footage.

## Judging criteria alignment

| Criterion | Evidence to show |
|---|---|
| Working Product — 30% | Wallet connection, policy request, wallet signature, Testnet submission and Horizon read-back |
| Innovation — 25% | Separation of agent intent, organization authorization, human signing and independent verification |
| Market Fit — 25% | Fintechs, payment platforms, AI-agent developers and enterprises that need governed machine payments |
| Code Quality — 20% | TypeScript build, API identity/policy tests, XDR verification foundations, clear security boundaries and public documentation |

## Claims discipline

Do not claim any of the following unless separately implemented and verified:

- A live LLM agent autonomously generated the request. The current “Procurement Agent” in the demo is a simulated agent identity and the operator enters the payment details.
- Mainnet or real-fund support.
- USDC support. This demo currently sends native XLM only.
- Production-ready policy enforcement, custody or security certification.
- Full backend signing-coordinator integration. The browser currently signs through the user's Varial wallet.
- A successful Testnet transaction before the live rehearsal produces a verified hash and ledger record.

## Recovery if something goes wrong

- **Wallet not detected:** stop and install/unlock Varial; do not substitute a secret-key field.
- **Wrong network:** switch the wallet to Testnet and reconnect.
- **Account not funded:** fund a dedicated Testnet account before the demo.
- **Policy denied or approval pending:** show the policy outcome; do not bypass the policy by claiming the local fallback is equivalent.
- **Horizon submission or verification fails:** show the failure state. Do not display a fabricated hash or call the payment successful.
- **Network outage:** use a clearly labelled prerecorded backup only if it was captured from a real successful Testnet run.

## Closing statement

“AION X is building a trust and control layer for agent payments: agents can request, policy decides, the user controls the key, and the ledger provides the evidence.”
