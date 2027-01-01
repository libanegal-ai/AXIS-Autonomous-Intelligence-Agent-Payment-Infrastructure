import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createHmacSignatureForTest } from "./test-helpers";

test("Fystack HMAC signing follows hex-then-base64 encoding", () => {
  const actual = createHmacSignatureForTest("secret", "GET", "/api/v1/networks", "1700000000", "");
  const canonical = "method=GET&path=/api/v1/networks&timestamp=1700000000&body=";
  const expectedHex = createHmac("sha256", "secret").update(canonical, "utf8").digest("hex");
  assert.equal(actual, Buffer.from(expectedHex, "utf8").toString("base64"));
});

import { createHmac } from "node:crypto";
