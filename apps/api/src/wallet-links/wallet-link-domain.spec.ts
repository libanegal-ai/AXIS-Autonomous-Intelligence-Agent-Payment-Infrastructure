import test from "node:test";
import assert from "node:assert/strict";
import { getWalletLinkDomain } from "./wallet-link-domain";

test("uses localhost for non-production development when no domain is configured", () => {
  assert.equal(getWalletLinkDomain(undefined, "development"), "localhost:5173");
});

test("requires an explicit wallet-link domain in production", () => {
  assert.throws(() => getWalletLinkDomain(undefined, "production"), /must be configured in production/u);
});

test("accepts a canonical frontend hostname with an optional port", () => {
  assert.equal(getWalletLinkDomain("aion-x-demo.onrender.com", "production"), "aion-x-demo.onrender.com");
  assert.equal(getWalletLinkDomain("localhost:5173", "test"), "localhost:5173");
});

test("rejects schemes, paths, credentials and non-canonical host values", () => {
  for (const value of [
    "https://aion-x-demo.onrender.com",
    "aion-x-demo.onrender.com/path",
    "user:pass@aion-x-demo.onrender.com",
    "aion-x-demo.onrender.com/",
  ]) {
    assert.throws(() => getWalletLinkDomain(value, "production"));
  }
});
