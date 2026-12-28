import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePaymentPolicy, type PaymentPolicy } from "../payments/payment-policy";

const recipient = "G" + "A".repeat(55);
const policy: PaymentPolicy = {
  version: 1,
  enabled: true,
  maxPerTransaction: "25",
  dailyLimit: "100",
  approvalThreshold: "10",
  allowedAssets: ["native"],
  allowedRecipients: [recipient],
};

const evaluate = (overrides: Partial<Parameters<typeof evaluatePaymentPolicy>[0]> = {}) =>
  evaluatePaymentPolicy({
    policy,
    amount: "2.5",
    assetId: "native",
    recipient,
    spentToday: "0",
    ...overrides,
  });

test("allows a payment inside all policy limits", () => {
  assert.deepEqual(evaluate(), {
    outcome: "ALLOW",
    reason: "WITHIN_POLICY",
    policyVersion: 1,
  });
});

test("requires human approval at the configured threshold", () => {
  assert.equal(evaluate({ amount: "10" }).outcome, "REQUIRE_HUMAN_APPROVAL");
});

test("denies a recipient that is not allowlisted", () => {
  assert.equal(evaluate({ recipient: "G" + "B".repeat(55) }).reason, "RECIPIENT_NOT_ALLOWLISTED");
});

test("denies an asset that is not allowlisted", () => {
  assert.equal(evaluate({ assetId: "USDC:G" + "A".repeat(55) }).reason, "ASSET_NOT_ALLOWED");
});

test("denies a payment above the per-transaction cap", () => {
  assert.equal(evaluate({ amount: "25.0000001" }).reason, "PER_TRANSACTION_LIMIT_EXCEEDED");
});

test("denies a payment that would exceed the daily cap", () => {
  assert.equal(evaluate({ amount: "1", spentToday: "99.0000001" }).reason, "DAILY_SPENDING_LIMIT_EXCEEDED");
});

test("uses exact decimal arithmetic at seven decimal places", () => {
  assert.equal(evaluate({ amount: "0.0000001", spentToday: "99.9999999" }).reason, "DAILY_SPENDING_LIMIT_EXCEEDED");
});

test("fails closed for malformed or zero amounts", () => {
  assert.equal(evaluate({ amount: "1e3" }).reason, "INVALID_AMOUNT");
  assert.equal(evaluate({ amount: "0" }).reason, "INVALID_AMOUNT");
});

test("fails closed when the policy is disabled", () => {
  assert.equal(evaluate({ policy: { ...policy, enabled: false } }).reason, "POLICY_DISABLED");
});
