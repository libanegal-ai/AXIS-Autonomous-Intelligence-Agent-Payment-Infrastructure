import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateTransactionPolicy, TransactionPolicy, TransactionIntent } from "./transaction-policy";

const policy: TransactionPolicy = {
  enabled: true,
  emergencyFrozen: false,
  allowedNetworks: ["stellar-testnet"],
  allowedAssets: ["USDC"],
  allowedRecipients: ["GABC123"],
  perTransactionLimit: { assetCode: "USDC", amount: "500" },
  dailyLimit: { assetCode: "USDC", amount: "1000" },
  monthlyLimit: { assetCode: "USDC", amount: "5000" },
  approvalAbove: { assetCode: "USDC", amount: "100" },
};
const intent: TransactionIntent = {
  organizationId: "org-1", agentId: "agent-1", network: "stellar-testnet",
  assetCode: "USDC", recipient: "GABC123", amount: "50.25", idempotencyKey: "pay-001",
};
const spend = { dailySpent: "100", monthlySpent: "400", snapshotAsOf: "2026-12-26T00:00:00.000Z" };

test("allows a valid transaction within policy", () => {
  assert.deepEqual(evaluateTransactionPolicy(policy, intent, spend), { outcome: "ALLOW", code: "POLICY_APPROVED" });
});
test("blocks when emergency freeze is active", () => {
  assert.equal(evaluateTransactionPolicy({ ...policy, emergencyFrozen: true }, intent, spend).code, "EMERGENCY_FREEZE_ACTIVE");
});
test("blocks unapproved recipients", () => {
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, recipient: "GOTHER" }, spend).code, "RECIPIENT_NOT_ALLOWLISTED");
});
test("requires human approval above threshold", () => {
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, amount: "100.01" }, spend).outcome, "REQUIRE_APPROVAL");
});
test("blocks daily aggregate overspend", () => {
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, amount: "950" }, spend).code, "PER_TRANSACTION_LIMIT_EXCEEDED");
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, amount: "450" }, { ...spend, dailySpent: "600" }).code, "DAILY_LIMIT_EXCEEDED");
});
test("fails closed when ledger snapshot is missing", () => {
  assert.equal(evaluateTransactionPolicy(policy, intent, null).code, "AUTHORITATIVE_SPEND_SNAPSHOT_REQUIRED");
});
test("uses decimal-safe arithmetic and rejects malformed amounts", () => {
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, amount: "0.000000000000000001" }, spend).outcome, "ALLOW");
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, amount: "1e3" }, spend).code, "INVALID_AMOUNT");
});
test("blocks disallowed networks and assets", () => {
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, network: "mainnet" }, spend).code, "NETWORK_NOT_ALLOWLISTED");
  assert.equal(evaluateTransactionPolicy(policy, { ...intent, assetCode: "XLM" }, spend).code, "ASSET_NOT_ALLOWLISTED");
});
