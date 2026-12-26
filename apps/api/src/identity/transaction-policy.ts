export type PolicyLimit = { assetCode: string; amount: string };
export type TransactionPolicy = {
  enabled: boolean;
  emergencyFrozen: boolean;
  allowedNetworks: string[];
  allowedAssets: string[];
  allowedRecipients: string[];
  perTransactionLimit?: PolicyLimit;
  dailyLimit?: PolicyLimit;
  monthlyLimit?: PolicyLimit;
  approvalAbove?: PolicyLimit;
};
export type SpendSnapshot = {
  dailySpent: string;
  monthlySpent: string;
  snapshotAsOf: string;
};
export type TransactionIntent = {
  organizationId: string;
  agentId: string;
  network: string;
  assetCode: string;
  recipient: string;
  amount: string;
  idempotencyKey: string;
};
export type PolicyDecision =
  | { outcome: "BLOCK"; code: string }
  | { outcome: "REQUIRE_APPROVAL"; code: "HUMAN_APPROVAL_REQUIRED" }
  | { outcome: "ALLOW"; code: "POLICY_APPROVED" };

const MAX_AMOUNT_SCALE = 18;
const MAX_AMOUNT_DIGITS = 36;

function toUnits(value: string): { units: bigint; scale: number } | null {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]*)(\.[0-9]{1,18})?$/u.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const digits = (whole + fraction).replace(/^0+(?=\d)/u, "");
  if (digits.length > MAX_AMOUNT_DIGITS || fraction.length > MAX_AMOUNT_SCALE) return null;
  return { units: BigInt(digits), scale: fraction.length };
}

function compareAmounts(left: string, right: string): number | null {
  const a = toUnits(left);
  const b = toUnits(right);
  if (!a || !b) return null;
  const scale = Math.max(a.scale, b.scale);
  const av = a.units * 10n ** BigInt(scale - a.scale);
  const bv = b.units * 10n ** BigInt(scale - b.scale);
  return av < bv ? -1 : av > bv ? 1 : 0;
}

function matchesLimit(amount: string, limit: PolicyLimit | undefined, assetCode: string): boolean | null {
  if (!limit) return true;
  if (limit.assetCode !== assetCode) return false;
  const comparison = compareAmounts(amount, limit.amount);
  return comparison === null ? null : comparison <= 0;
}

/** Pure, fail-closed policy decision. Spend snapshots must come from the authoritative ledger. */
export function evaluateTransactionPolicy(
  policy: TransactionPolicy,
  intent: TransactionIntent,
  spend: SpendSnapshot | null,
): PolicyDecision {
  if (!policy.enabled) return { outcome: "BLOCK", code: "POLICY_DISABLED" };
  if (policy.emergencyFrozen) return { outcome: "BLOCK", code: "EMERGENCY_FREEZE_ACTIVE" };
  if (!intent.organizationId || !intent.agentId || !intent.idempotencyKey) {
    return { outcome: "BLOCK", code: "IDENTITY_OR_IDEMPOTENCY_REQUIRED" };
  }
  if (!/^[A-Z0-9]{2,12}$/u.test(intent.assetCode)) return { outcome: "BLOCK", code: "INVALID_ASSET_CODE" };
  if (!intent.network || !intent.recipient) return { outcome: "BLOCK", code: "NETWORK_AND_RECIPIENT_REQUIRED" };
  const amount = toUnits(intent.amount);
  if (!amount || amount.units <= 0n) return { outcome: "BLOCK", code: "INVALID_AMOUNT" };
  if (!policy.allowedNetworks.includes(intent.network)) return { outcome: "BLOCK", code: "NETWORK_NOT_ALLOWLISTED" };
  if (!policy.allowedAssets.includes(intent.assetCode)) return { outcome: "BLOCK", code: "ASSET_NOT_ALLOWLISTED" };
  if (!policy.allowedRecipients.includes(intent.recipient)) return { outcome: "BLOCK", code: "RECIPIENT_NOT_ALLOWLISTED" };

  const perTx = matchesLimit(intent.amount, policy.perTransactionLimit, intent.assetCode);
  if (perTx === null) return { outcome: "BLOCK", code: "INVALID_POLICY_AMOUNT" };
  if (!perTx) return { outcome: "BLOCK", code: "PER_TRANSACTION_LIMIT_EXCEEDED" };

  if (policy.dailyLimit || policy.monthlyLimit) {
    if (!spend || !Number.isFinite(Date.parse(spend.snapshotAsOf))) {
      return { outcome: "BLOCK", code: "AUTHORITATIVE_SPEND_SNAPSHOT_REQUIRED" };
    }
    for (const [spent, limit, code] of [
      [spend.dailySpent, policy.dailyLimit, "DAILY_LIMIT_EXCEEDED"],
      [spend.monthlySpent, policy.monthlyLimit, "MONTHLY_LIMIT_EXCEEDED"],
    ] as const) {
      if (!limit) continue;
      if (limit.assetCode !== intent.assetCode) return { outcome: "BLOCK", code: "LIMIT_ASSET_MISMATCH" };
      const spentCmp = compareAmounts(spent, limit.amount);
      const amountCmp = compareAmounts(intent.amount, limit.amount);
      if (spentCmp === null || amountCmp === null) return { outcome: "BLOCK", code: "INVALID_SPEND_SNAPSHOT" };
      const total = addAmounts(spent, intent.amount);
      if (total === null) return { outcome: "BLOCK", code: "INVALID_SPEND_SNAPSHOT" };
      const totalCmp = compareAmounts(total, limit.amount);
      if (totalCmp === null || totalCmp > 0) return { outcome: "BLOCK", code };
    }
  }

  const approval = matchesLimit(intent.amount, policy.approvalAbove, intent.assetCode);
  if (approval === null) return { outcome: "BLOCK", code: "INVALID_APPROVAL_THRESHOLD" };
  if (policy.approvalAbove && compareAmounts(intent.amount, policy.approvalAbove.amount) === 1) {
    return { outcome: "REQUIRE_APPROVAL", code: "HUMAN_APPROVAL_REQUIRED" };
  }
  return { outcome: "ALLOW", code: "POLICY_APPROVED" };
}

function addAmounts(left: string, right: string): string | null {
  const a = toUnits(left);
  const b = toUnits(right);
  if (!a || !b) return null;
  const scale = Math.max(a.scale, b.scale);
  const sum = a.units * 10n ** BigInt(scale - a.scale) + b.units * 10n ** BigInt(scale - b.scale);
  const digits = sum.toString().padStart(scale + 1, "0");
  if (scale === 0) return digits;
  const whole = digits.slice(0, -scale);
  const fraction = digits.slice(-scale).replace(/0+$/u, "");
  return fraction ? whole + "." + fraction : whole;
}
