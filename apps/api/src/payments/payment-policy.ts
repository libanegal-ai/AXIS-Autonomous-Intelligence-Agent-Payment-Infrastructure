export type PaymentPolicy = {
  version: number;
  enabled: boolean;
  /** Maximum amount for one payment, expressed as a decimal string. */
  maxPerTransaction: string;
  /** Maximum aggregate spend in the active daily window, decimal string. */
  dailyLimit: string;
  /** Spend at or above this amount requires explicit human approval. */
  approvalThreshold: string;
  /** Canonical asset identifiers, e.g. "native" or "USDC:G...ISSUER". */
  allowedAssets: string[];
  /** Exact destination addresses approved by the wallet owner. */
  allowedRecipients: string[];
};

export type PaymentPolicyInput = {
  policy: PaymentPolicy;
  amount: string;
  assetId: string;
  recipient: string;
  spentToday: string;
};

export type PaymentPolicyDecision =
  | { outcome: "DENY"; reason: string; policyVersion: number }
  | { outcome: "ALLOW"; reason: "WITHIN_POLICY"; policyVersion: number }
  | { outcome: "REQUIRE_HUMAN_APPROVAL"; reason: "APPROVAL_THRESHOLD_REACHED"; policyVersion: number };

const DECIMAL = /^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u;
const ASSET_ID = /^(?:native|[A-Z0-9]{1,12}:G[A-Z2-7]{55})$/u;

/** Parse non-negative Stellar-precision decimal strings without floating-point arithmetic. */
function toUnits(value: string): bigint | null {
  if (typeof value !== "string" || value.length > 64 || !DECIMAL.test(value)) return null;
  const parts = value.split(".");
  const whole = parts[0];
  if (whole === undefined) return null;
  const fraction = parts[1] ?? "";
  return BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
}

export function evaluatePaymentPolicy(input: PaymentPolicyInput): PaymentPolicyDecision {
  const { policy } = input;
  const deny = (reason: string): PaymentPolicyDecision => ({
    outcome: "DENY",
    reason,
    policyVersion: policy.version,
  });

  if (!Number.isSafeInteger(policy.version) || policy.version < 1) return deny("INVALID_POLICY_VERSION");
  if (!policy.enabled) return deny("POLICY_DISABLED");

  const amount = toUnits(input.amount);
  const spent = toUnits(input.spentToday);
  const maximum = toUnits(policy.maxPerTransaction);
  const dailyLimit = toUnits(policy.dailyLimit);
  const approvalThreshold = toUnits(policy.approvalThreshold);

  if (amount === null || amount === 0n) return deny("INVALID_AMOUNT");
  if (spent === null || maximum === null || dailyLimit === null || approvalThreshold === null) {
    return deny("INVALID_POLICY_OR_SPEND_VALUE");
  }
  if (!ASSET_ID.test(input.assetId)) return deny("INVALID_ASSET_ID");
  if (!input.recipient || input.recipient.length > 128) return deny("INVALID_RECIPIENT");
  if (!Array.isArray(policy.allowedAssets) || !policy.allowedAssets.includes(input.assetId)) {
    return deny("ASSET_NOT_ALLOWED");
  }
  if (!Array.isArray(policy.allowedRecipients) || !policy.allowedRecipients.includes(input.recipient)) {
    return deny("RECIPIENT_NOT_ALLOWLISTED");
  }
  if (amount > maximum) return deny("PER_TRANSACTION_LIMIT_EXCEEDED");
  if (spent + amount > dailyLimit) return deny("DAILY_SPENDING_LIMIT_EXCEEDED");

  if (amount >= approvalThreshold) {
    return {
      outcome: "REQUIRE_HUMAN_APPROVAL",
      reason: "APPROVAL_THRESHOLD_REACHED",
      policyVersion: policy.version,
    };
  }

  return { outcome: "ALLOW", reason: "WITHIN_POLICY", policyVersion: policy.version };
}
