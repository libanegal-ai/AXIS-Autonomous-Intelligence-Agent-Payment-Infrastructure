import assert from "node:assert/strict";
import test from "node:test";
import { parseAmount, sameAmount } from "./payments.service";

test("payment amounts enforce Stellar XLM seven-place precision and accept a 10 XLM demo payment", () => {
  assert.equal(parseAmount("1.0000001").toFixed(7), "1.0000001");
  assert.equal(parseAmount("10").toFixed(7), "10.0000000");
});

test("payment amounts reject zero, exponent notation and excess precision", () => {
  assert.throws(() => parseAmount("0"));
  assert.throws(() => parseAmount("1e3"));
  assert.throws(() => parseAmount("1.00000001"));
});

test("chain amounts compare as exact decimals, not floating point", () => {
  assert.equal(sameAmount("1", "1.000000000000000000"), true);
  assert.equal(sameAmount("0.1", "0.100000000000000001"), false);
});
