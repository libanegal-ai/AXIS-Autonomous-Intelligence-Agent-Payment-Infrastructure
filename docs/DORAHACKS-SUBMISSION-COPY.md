# AION X — DoraHacks Project Description

**Project title:** AION X — Autonomous Intelligence & Agent Payment Infrastructure  
**Category:** AI Agents · Payments · Financial Infrastructure  
**Builder:** Axis Ledger Lab Ltd  
**Tagline:** Intelligence That Acts. Payments That Verify. Infrastructure That Scales.

## Overview

AION X is an AI agent payment infrastructure designed to connect intelligent agents, human authorization, blockchain wallets and verifiable financial transactions through the Stellar network.

Our vision is to build secure infrastructure where AI agents can prepare payment actions, apply policy-based controls, request human authorization and interact with blockchain payment systems while maintaining transparency, accountability and independent verification.

**Core principle:** AI may initiate. Policies must authorize. Secure infrastructure must execute. Independent evidence must verify.

## Core capabilities

- **AI Agent Infrastructure:** Provides the foundation for organisation-scoped agents and controlled payment-request workflows.
- **Wallet Connectivity:** Connects Stellar wallets and supports cryptographic wallet-ownership verification.
- **Human Authorization:** Separates agent payment initiation from human approval and wallet-owner signing.
- **Stellar Integration:** Demonstrates native XLM payment workflows on Stellar Testnet.
- **Transaction Verification:** Uses Stellar Horizon to independently inspect submitted transactions and payment operations.
- **Security & Governance:** Uses least-privilege agent credentials, policy controls, approval separation and auditability; private wallet keys remain outside AI systems.

An agent credential is restricted to creating payment intents. The agent cannot approve, sign, broadcast, reconcile payments or access wallet private keys. A separate authorised human approves the request, and the wallet owner signs the transaction through their wallet.

## Working demonstration

AION X has demonstrated a successful **10 XLM native payment on Stellar Testnet**, signed through a human-controlled wallet and independently verified through Stellar Horizon.

**Verified transaction hash:**

`cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be`

[View transaction on Stellar Expert](https://stellar.expert/explorer/testnet/tx/cb325c84f4f0e5ced6cefbb6896a8a2a634e59d989162376b7a008e3a88137be)

This transaction is evidence of a successful human-controlled Stellar Testnet payment. It must not be represented as proof that the payment originated from the complete agent-governance lifecycle. The wider repository contains additional Testnet transaction records; those records are network-level evidence and are kept distinct from an independently witnessed end-to-end agent payment.

## Product pillars

1. **AION Agent Wallet** — agent identity, scoped permissions and human-controlled wallet access.
2. **AION Payment Infrastructure** — payment intents, policy checks, separate human approval and Stellar settlement verification.
3. **AION Payments Intelligence** — payment activity and audit visibility; advanced analytics remain roadmap work.
4. **AION Treasury & Cross-chain** — early financial data foundations; cross-chain execution is not implemented.
5. **AION Trust & Security** — least privilege, approval separation, credential controls and auditability; independent security review remains outstanding.

## Technology

- TypeScript, React and Vite.
- Node.js, NestJS, Prisma and PostgreSQL.
- Stellar SDK, Stellar Testnet and Horizon.
- Stellar-compatible wallet integration and SEP-53 wallet identity proof.
- GitHub Actions for automated validation.
- Render is the selected hosting direction.

## Innovation & long-term vision

AION X aims to bridge AI-agent intelligence and blockchain payment infrastructure through a governed and verifiable approach to agent-assisted financial interactions.

Our long-term vision is to enable developers, businesses and digital ecosystems to build AI-powered payment workflows with clear authorization, security boundaries and accountability.

## Current scope and honest limitations

- The demonstrated network and asset scope is **Stellar Testnet and native XLM**.
- Mainnet, production stablecoins, cross-chain settlement and real-money custody are not claimed as implemented.
- AI agents do not receive wallet private keys and cannot autonomously sign or move funds.
- A witnessed judge-run payment through every governance step, clean-clone reproducibility, desktop compatibility evidence, customer validation and independent security review remain outstanding.
- This is a prototype, not an audited or production-ready financial service.

## Links

- **GitHub repository:** https://github.com/libanegal-ai/AXIS-Autonomous-Intelligence-Agent-Payment-Infrastructure
- **DoraHacks project:** https://dorahacks.io/build/56947
- **Stellar Hacks: Full Orbit:** https://dorahacks.io/hackathon/stellar-hacks-full-orbit

**AION X — Intelligence That Acts. Payments That Verify. Infrastructure That Scales.**

Built by **Axis Ledger Lab Ltd**.
