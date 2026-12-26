export type PolicyEvaluationInput = {
  amount: string; perTransactionLimit: string; dailyUsed: string; dailyLimit: string;
  monthlyUsed: string; monthlyLimit: string; approvalThreshold: string;
  recipient: string; allowedRecipients: string[]; network: string; allowedNetworks: string[];
};
export type PolicyEvaluation = {
  allowed: boolean; requiresApproval: boolean;
  reason: "POLICY_LIMIT_EXCEEDED" | "RECIPIENT_NOT_ALLOWLISTED" | "NETWORK_NOT_ALLOWLISTED" | "APPROVAL_REQUIRED" | "AUTHORIZED";
};
const SCALE = 10n ** 18n;
export function toFixedUnits(value: string): bigint {
  if (!/^(?:0|[1-9]\d{0,17})(?:\.\d{1,18})?$/u.test(value)) throw new Error("Invalid fixed precision decimal.");
  const parts = value.split(".");
  const whole = parts[0] ?? "0";
  const fraction = parts[1] ?? "";
  return BigInt(whole) * SCALE + BigInt((fraction + "0".repeat(18)).slice(0, 18));
}
export function evaluatePaymentPolicy(input: PolicyEvaluationInput): PolicyEvaluation {
  const amount = toFixedUnits(input.amount);
  if (amount <= 0n || amount > toFixedUnits(input.perTransactionLimit) ||
      toFixedUnits(input.dailyUsed) + amount > toFixedUnits(input.dailyLimit) ||
      toFixedUnits(input.monthlyUsed) + amount > toFixedUnits(input.monthlyLimit)) {
    return { allowed: false, requiresApproval: false, reason: "POLICY_LIMIT_EXCEEDED" };
  }
  if (!input.allowedRecipients.includes(input.recipient)) return { allowed: false, requiresApproval: false, reason: "RECIPIENT_NOT_ALLOWLISTED" };
  if (!input.allowedNetworks.includes(input.network)) return { allowed: false, requiresApproval: false, reason: "NETWORK_NOT_ALLOWLISTED" };
  const requiresApproval = amount > toFixedUnits(input.approvalThreshold);
  return { allowed: true, requiresApproval, reason: requiresApproval ? "APPROVAL_REQUIRED" : "AUTHORIZED" };
}
