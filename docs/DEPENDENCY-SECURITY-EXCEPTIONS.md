# AION X — Dependency Security Exceptions

Last reviewed: 29 December 2026

## Scope

The AION X API and browser demo are audited separately. The API dependency tree currently has no reported vulnerabilities in the GitHub Actions audit. The browser demo includes the Stellar Wallets Kit for mobile WalletConnect, so its dependency tree includes third-party wallet adapters that AION X does not execute as server-side payment logic.

## Explicit upstream exception

### Zod 3 — GHSA-mrhx-c7xc-m3w5 (High)

- Affected package: `zod` 3.x, pulled through the Reown wallet UI dependency tree of `@creit.tech/stellar-wallets-kit`.
- The published fix is in Zod 4.6.6 or later. The current upstream Reown wallet package still pins Zod 3, and forcing Zod 4 under that dependency is a breaking, unverified change.
- AION X does not override Zod across a major version boundary. Doing so without wallet integration tests could break wallet connection and signing.
- This advisory is the only high-severity exception accepted by `apps/demo/scripts/audit-dependencies.mjs`. Any new high-severity advisory and every critical advisory fail CI.

Upstream tracking: https://github.com/stellar/smart-account-kit/issues/35  
Advisory: https://github.com/advisories/GHSA-mrhx-c7xc-m3w5

## Known low-severity upstream issue

### Elliptic — GHSA-848j-6mx2-7j84 (Low)

- The package is pulled through the optional HOT Wallet / NEAR adapter dependency path in Stellar Wallets Kit.
- The advisory has no patched npm release as of this review.
- AION X does not use Elliptic directly for its server-side signing path; wallet signing remains in the user's wallet. This does not eliminate the browser dependency risk.
- Reassess when Elliptic or Stellar Wallets Kit publishes a patched dependency chain.

Advisory: https://github.com/advisories/GHSA-848j-6mx2-7j84

## Remediations applied

- Pin Axios to 1.23.0 in API and demo dependency resolution to remove the reported Axios advisories.
- Pin `es-toolkit` to 1.53.1 to move beyond the affected range.
- Pin `semver` to 7.8.6 to move beyond the affected range.
- CI fails on any unapproved high or critical advisory in the API; demo CI permits only the explicitly documented Zod advisory and fails on other high or critical advisories.
- No forced major-version upgrades are used for wallet dependencies.

## Release rule

Do not describe the browser demo as having zero vulnerabilities while the Zod exception remains. Keep the exception visible in release notes and re-check it before each release or when upstream wallet packages change. A clean audit does not replace wallet-device tests or an independent security review.
