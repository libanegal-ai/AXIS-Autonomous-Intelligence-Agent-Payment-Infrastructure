import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createHmac } from "node:crypto";
import { ServiceUnavailableException } from "@nestjs/common";
import { createFystackHmacSignature, FystackService } from "./fystack.service";

test("Fystack HMAC signing follows hex-then-base64 encoding", () => {
  const actual = createFystackHmacSignature("secret", "GET", "/api/v1/networks", "1700000000", "");
  const canonical = "method=GET&path=/api/v1/networks&timestamp=1700000000&body=";
  const expectedHex = createHmac("sha256", "secret").update(canonical, "utf8").digest("hex");
  assert.equal(actual, Buffer.from(expectedHex, "utf8").toString("base64"));
});

test("Fystack HMAC signing uppercases the HTTP method", () => {
  const lower = createFystackHmacSignature("secret", "get", "/api/v1/networks", "1700000000");
  const upper = createFystackHmacSignature("secret", "GET", "/api/v1/networks", "1700000000");
  assert.equal(lower, upper);
});

test("Fystack is not considered configured unless sandbox is explicitly selected", async () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
  };
  try {
    delete process.env.FYSTACK_ENVIRONMENT;
    process.env.FYSTACK_API_KEY = "key";
    process.env.FYSTACK_API_SECRET = "secret";
    process.env.FYSTACK_WORKSPACE_ID = "workspace";
    assert.equal(new FystackService().getStatus().configured, false);
    await assert.rejects(() => new FystackService().getNetworks(), ServiceUnavailableException);
  } finally {
    if (previous.environment === undefined) delete process.env.FYSTACK_ENVIRONMENT;
    else process.env.FYSTACK_ENVIRONMENT = previous.environment;
    if (previous.key === undefined) delete process.env.FYSTACK_API_KEY;
    else process.env.FYSTACK_API_KEY = previous.key;
    if (previous.secret === undefined) delete process.env.FYSTACK_API_SECRET;
    else process.env.FYSTACK_API_SECRET = previous.secret;
    if (previous.workspace === undefined) delete process.env.FYSTACK_WORKSPACE_ID;
    else process.env.FYSTACK_WORKSPACE_ID = previous.workspace;
  }
});
