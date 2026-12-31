import assert from "node:assert/strict";
import test from "node:test";
import { getWalletLinkDomain } from "./wallet-link-domain";

test("uses localhost host fallback only outside production", () => {
  assert.equal(getWalletLinkDomain(undefined, "test"), "localhost:5173");
  assert.throws(() => getWalletLinkDomain(undefined, "production"));
});

test("accepts a canonical production host only when its HTTPS origin is CORS-allowed", () => {
  assert.equal(
    getWalletLinkDomain("aion-x.example.com", "production", "https://aion-x.example.com,https://admin.example.com"),
    "aion-x.example.com",
  );
});

test("rejects non-allowlisted, localhost and non-canonical production hosts", () => {
  assert.throws(() => getWalletLinkDomain("aion-x.example.com", "production", "https://other.example.com"));
  assert.throws(() => getWalletLinkDomain("localhost:5173", "production", "https://localhost:5173"));
  assert.throws(() => getWalletLinkDomain("https://aion-x.example.com", "production", "https://aion-x.example.com"));
  assert.throws(() => getWalletLinkDomain("aion-x.example.com/path", "production", "https://aion-x.example.com"));
});

test("allows the canonical local development host", () => {
  assert.equal(
    getWalletLinkDomain("localhost:5173", "development", "http://localhost:5173"),
    "localhost:5173",
  );
});
