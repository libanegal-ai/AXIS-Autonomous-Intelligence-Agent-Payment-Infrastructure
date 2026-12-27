# AION X — Market Fit and Pilot Validation Plan

**Status:** hypothesis and validation plan; not evidence of customer demand, signed pilots, revenue, or market share.

## 1. Problem statement

AI agents can initiate digital workflows, but businesses need controls before those workflows move money. A payment integration alone does not answer:

- Which organisation and agent requested the payment?
- Which policy allowed or blocked it?
- Which distinct humans approved it?
- Which wallet owner signed the exact transaction?
- Was the on-chain payment exactly the one that was approved?
- Can the organisation reproduce the full audit trail later?

AION X focuses on this governance and evidence gap around agent-related payments. It is not positioned as a replacement for wallets, payment networks, custodians, or existing accounting systems.

## 2. Initial customer segments

| Segment | Buyer / champion | Job to be done | Evidence required to validate |
|---|---|---|---|
| AI-agent SaaS builders | Founder, CTO, platform engineer | Let agents request payments with spending controls and auditable approvals | 5+ interviews; 2 design partners; API integration trial |
| Agent-tool marketplaces | Marketplace operator, payments lead | Govern pay-per-use and machine-to-machine settlement | Tool-call payment prototype; merchant interviews; conversion and failure metrics |
| Digital-asset businesses | Operations lead, treasury manager | Control organisation wallet spending and reconcile transactions | Policy workflow pilot; reconciliation accuracy; approval latency |
| Web3 infrastructure teams | Developer relations, protocol engineer | Add an approval and evidence layer around Stellar payments | SDK integration test; developer feedback; repeat usage |

These are candidate segments, not confirmed customers.

## 3. Initial value proposition

**For organisations building AI-enabled products on Stellar, AION X provides a policy and approval layer between software-initiated payment requests and a human-controlled wallet signature, then records and reconciles the resulting Testnet transaction.**

The first product wedge is intentionally narrow:

- Stellar Testnet.
- Native XLM only.
- Organisation-scoped spending policy.
- Distinct human approvals.
- Non-custodial wallet signing.
- Pre-broadcast transaction-hash reservation.
- Independent Horizon reconciliation.

Do not claim support for other networks, stablecoins, autonomous custody, or production treasury operations until implemented and tested.

## 4. Alternatives and differentiation hypothesis

Potential alternatives include direct wallet SDK integration, custom backend approval code, multisignature or smart-account workflows, and agent payment protocols such as x402 or MPP.

AION X's differentiation hypothesis is not that it replaces those systems. It is that it provides an auditable organisation-level control plane around payment requests: policy evaluation, distinct human approvals, wallet-owner signing, idempotent submission reservation, and on-chain reconciliation.

This positioning must be tested with developers who already use or are evaluating those alternatives. No x402 or MPP integration is claimed in the current prototype.

## 5. Pilot design

### Pilot A — AI-agent SaaS builder

- **Participant:** one developer team building an agent that needs to pay for an API, tool, or service.
- **Scope:** sandbox account, Testnet wallet, one organisation policy, two approvers, one native-XLM payment.
- **Success criteria:** setup in under 30 minutes; policy blocks an over-limit request; requester cannot self-approve; second approver unlocks signing; Horizon reconciliation matches the approved intent; complete audit trail can be exported.
- **Stop criteria:** unexplained state mismatch, duplicate broadcast, incorrect destination/amount, missing audit event, or inability to reconcile.

### Pilot B — Treasury / operations team

- **Participant:** one organisation managing a shared Testnet wallet workflow.
- **Scope:** approval matrix, daily limit, linked signer wallet, payment queue, and reconciliation.
- **Success criteria:** all requests are traceable; all approvals are distinct and attributable; all confirmed payments match their authorised intent; operators can recover safely after a browser interruption.

These pilots are proposals. No participant, commitment, or completed pilot is represented as secured.

## 6. Discovery questions

1. What agent or automated workflow currently needs to initiate payments?
2. Who is accountable for approving those payments?
3. Which failures or fraud scenarios are most concerning?
4. How are spending limits and approvals implemented today?
5. Which wallet and payment networks are already used?
6. Is a human signature acceptable, or is a smart-account / delegated-authorisation workflow required?
7. What audit and reconciliation evidence must be retained?
8. What would make the team adopt a third-party control layer rather than build one internally?
9. What integration effort and monthly price would be acceptable?
10. What measurable outcome would justify continuing after a 30-day pilot?

## 7. Pricing hypotheses — not validated

| Package hypothesis | Possible price | Intended scope |
|---|---:|---|
| Developer Sandbox | Free | Testnet demo, limited API calls, one workspace |
| Builder | $29–$99/month | Development integrations, policy configuration, testnet evidence |
| Team | $299–$999/month | Multiple users, approval workflows, audit exports, higher usage limits |
| Enterprise | Custom | SSO, support commitments, deployment controls, bespoke integrations |

These are discovery ranges only. They are not approved prices, forecasts, revenue, or evidence of willingness to pay. Do not include them in financial projections as realised income.

## 8. Metrics to collect

- Time to first successful governed Testnet payment.
- Percentage of intents blocked correctly by policy.
- Approval completion rate and median approval time.
- Percentage of submitted payments reconciled to the exact approved intent.
- Duplicate-intent and duplicate-submission rate.
- Failed or expired intent rate.
- Developer integration time and weekly active workspaces.
- Repeat usage after the first successful workflow.
- Pilot conversion to paid contract and willingness-to-pay range.

## 9. Evidence log template

For every discovery interview or pilot, record:

- Date and participant organisation (with permission).
- Participant role and target segment.
- Problem described in the participant's own words.
- Current workaround and its cost.
- Prototype workflow tested.
- Observed outcome and measurable results.
- Objections, security requirements, and missing features.
- Whether the participant agreed to a follow-up or pilot.
- Permission to quote or publish the evidence.

Do not fabricate interview notes, logos, endorsements, customer counts, revenue, or pilot commitments.

## 10. Current market-fit status

**Status: clearly defined problem hypothesis and pilot plan; market demand remains unvalidated.**

To improve the Market Fit score, AION X needs real interviews, at least one repeatable pilot, measured user outcomes, and evidence of willingness to adopt or pay. A well-written market plan alone does not prove product-market fit.
