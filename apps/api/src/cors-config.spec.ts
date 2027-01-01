import assert from "node:assert/strict";
import test from "node:test";
import { getCorsOrigins } from "./cors-config";

test("development defaults to the local demo origin", () => {
  assert.deepEqual(getCorsOrigins({ NODE_ENV: "development" }), ["http://localhost:5173"]);
});

test("production requires an explicit HTTPS origin", () => {
  assert.throws(() => getCorsOrigins({ NODE_ENV: "production" }), /explicit HTTPS origins/u);
  assert.deepEqual(
    getCorsOrigins({ NODE_ENV: "production", CORS_ORIGINS: "https://demo.example.com" }),
    ["https://demo.example.com"],
  );
});

test("production rejects HTTP localhost and other insecure origins", () => {
  assert.throws(
    () => getCorsOrigins({ NODE_ENV: "production", CORS_ORIGINS: "http://localhost:5173" }),
    /exact origins/u,
  );
});

test("all environments reject paths, trailing slashes and malformed origins", () => {
  assert.throws(
    () => getCorsOrigins({ NODE_ENV: "development", CORS_ORIGINS: "http://localhost:5173/app" }),
    /exact origins/u,
  );
  assert.throws(
    () => getCorsOrigins({ NODE_ENV: "development", CORS_ORIGINS: "http://localhost:5173/" }),
    /exact origins/u,
  );
  assert.throws(
    () => getCorsOrigins({ NODE_ENV: "development", CORS_ORIGINS: "not-an-origin" }),
    /invalid origin/u,
  );
});
