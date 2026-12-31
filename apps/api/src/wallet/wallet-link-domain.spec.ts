import assert from "node:assert/strict";
import test from "node:test";
import { InternalServerErrorException } from "@nestjs/common";
import { resolveWalletLinkOrigin } from "./wallet-link-domain";

test("uses localhost fallback only outside production", () => {
  assert.equal(resolveWalletLinkOrigin({ NODE_ENV: "test" }), "http://localhost:5173");
  assert.throws(
    () => resolveWalletLinkOrigin({ NODE_ENV: "production" }),
    InternalServerErrorException,
  );
});

test("accepts a canonical HTTPS production origin listed in CORS", () => {
  assert.equal(resolveWalletLinkOrigin({
    NODE_ENV: "production",
    WALLET_LINK_DOMAIN: "https://demo.example.com",
    CORS_ORIGINS: "https://demo.example.com,https://admin.example.com",
  }), "https://demo.example.com");
});

test("rejects non-HTTPS production origins and origins absent from CORS", () => {
  assert.throws(() => resolveWalletLinkOrigin({
    NODE_ENV: "production",
    WALLET_LINK_DOMAIN: "http://demo.example.com",
    CORS_ORIGINS: "http://demo.example.com",
  }), InternalServerErrorException);
  assert.throws(() => resolveWalletLinkOrigin({
    NODE_ENV: "production",
    WALLET_LINK_DOMAIN: "https://demo.example.com",
    CORS_ORIGINS: "https://other.example.com",
  }), InternalServerErrorException);
});

test("rejects paths, credentials and non-canonical development hosts", () => {
  for (const value of [
    "https://demo.example.com/path",
    "https://user:pass@demo.example.com",
    "http://example.com",
    "https://demo.example.com.",
  ]) {
    assert.throws(() => resolveWalletLinkOrigin({
      NODE_ENV: "test",
      WALLET_LINK_DOMAIN: value,
      CORS_ORIGINS: value,
    }), InternalServerErrorException);
  }
});
