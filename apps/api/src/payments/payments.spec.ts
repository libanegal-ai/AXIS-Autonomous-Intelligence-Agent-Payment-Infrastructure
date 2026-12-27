import assert from "node:assert/strict";
import test from "node:test";
import { parseAmount, sameAmount } from "./payments.service";

test("payment amounts retain exact 18-place decimal precision", () => {
  assert.equal(parseAmount("1.000000000000000001").toFixed(18), "1.000000000000000001");
});

test("payment amounts reject zero, exponent notation and excess precision", () => {
  assert.throws(() => parseAmount("0"));
  assert.throws(() => parseAmount("1e3"));
  assert.throws(() => parseAmount("1.0000000000000000001"));
});

test("chain amounts compare as exact decimals, not floating point", () => {
  assert.equal(sameAmount("1", "1.000000000000000000"), true);
  assert.equal(sameAmount("0.1", "0.100000000000000001"), false);
});
