import assert from "node:assert/strict";
import test from "node:test";
import { evaluatePaymentPolicy, toFixedUnits } from "./policy-engine";
const base = {
  amount: "10.00", perTransactionLimit: "100", dailyUsed: "20", dailyLimit: "100",
  monthlyUsed: "200", monthlyLimit: "1000", approvalThreshold: "50",
  recipient: "GABC123456789", allowedRecipients: ["GABC123456789"],
  network: "stellar-testnet", allowedNetworks: ["stellar-testnet"],
};
test("allows payment within limits and allowlists", () => {
  assert.deepEqual(evaluatePaymentPolicy(base), { allowed: true, requiresApproval: false, reason: "AUTHORIZED" });
});
test("requires approval above threshold", () => {
  assert.equal(evaluatePaymentPolicy({ ...base, amount: "75" }).reason, "APPROVAL_REQUIRED");
});
test("blocks a payment exceeding daily limit", () => {
  assert.equal(evaluatePaymentPolicy({ ...base, amount: "81" }).reason, "POLICY_LIMIT_EXCEEDED");
});
test("blocks recipient or network outside allowlist", () => {
  assert.equal(evaluatePaymentPolicy({ ...base, recipient: "GOTHER123456" }).reason, "RECIPIENT_NOT_ALLOWLISTED");
  assert.equal(evaluatePaymentPolicy({ ...base, network: "unknown-chain" }).reason, "NETWORK_NOT_ALLOWLISTED");
});
test("uses fixed precision integer arithmetic", () => {
  assert.equal(toFixedUnits("0.000000000000000001"), 1n);
  assert.equal(toFixedUnits("1.000000000000000001"), 1000000000000000001n);
  assert.throws(() => toFixedUnits("1.0000000000000000001"));
});
