import test from "node:test";
import assert from "node:assert/strict";
import { getCorsAllowedOrigins, isCorsOriginAllowed } from "../cors-config";

test("development uses only explicit localhost demo origins by default", () => {
  const allowed = getCorsAllowedOrigins(undefined, "development");
  assert.equal(isCorsOriginAllowed("http://localhost:5173", allowed), true);
  assert.equal(isCorsOriginAllowed("http://127.0.0.1:5173", allowed), true);
  assert.equal(isCorsOriginAllowed("http://localhost:3001", allowed), false);
});

test("production requires an explicit exact-origin allowlist", () => {
  assert.throws(() => getCorsAllowedOrigins(undefined, "production"), /must be configured/u);
  const allowed = getCorsAllowedOrigins("https://demo.example.com, https://app.example.com", "production");
  assert.equal(isCorsOriginAllowed("https://demo.example.com", allowed), true);
  assert.equal(isCorsOriginAllowed("https://evil.example.com", allowed), false);
});

test("wildcards and non-HTTP origins are rejected", () => {
  assert.throws(() => getCorsAllowedOrigins("*", "production"), /wildcards are forbidden/u);
  assert.throws(() => getCorsAllowedOrigins("null", "production"), /exact HTTP\(S\) origins/u);
});

test("requests without an Origin header remain available to non-browser clients", () => {
  assert.equal(isCorsOriginAllowed(undefined, new Set(["https://demo.example.com"])), true);
});

test("CORS entries reject paths, trailing slashes and embedded credentials", () => {
  assert.throws(
    () => getCorsAllowedOrigins("https://demo.example.com/path", "production"),
    /canonical origins/u,
  );
  assert.throws(
    () => getCorsAllowedOrigins("https://demo.example.com/", "production"),
    /canonical origins/u,
  );
  assert.throws(
    () => getCorsAllowedOrigins("https://user:pass@demo.example.com", "production"),
    /canonical origins/u,
  );
});
