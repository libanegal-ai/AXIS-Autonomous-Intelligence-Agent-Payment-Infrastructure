import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createHmac } from "node:crypto";
import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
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


test("Fystack status never exposes configured secrets", () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
    organization: process.env.FYSTACK_ORGANIZATION_ID,
  };
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    process.env.FYSTACK_API_KEY = "private-api-key-value";
    process.env.FYSTACK_API_SECRET = "private-api-secret-value";
    process.env.FYSTACK_WORKSPACE_ID = "private-workspace-id";
    process.env.FYSTACK_ORGANIZATION_ID = "private-organization-id";
    const status = new FystackService().getStatus();
    const serialized = JSON.stringify(status);
    assert.equal(status.configured, true);
    assert.equal(status.credentialsConfigured, true);
    assert.equal(status.workspaceConfigured, true);
    assert.equal(status.organizationConfigured, true);
    assert.equal(status.executionEnabled, false);
    assert.equal(status.productionBlocked, true);
    assert.equal(serialized.includes("private-api-key-value"), false);
    assert.equal(serialized.includes("private-api-secret-value"), false);
    assert.equal(serialized.includes("private-workspace-id"), false);
    assert.equal(serialized.includes("private-organization-id"), false);
  } finally {
    if (previous.environment === undefined) delete process.env.FYSTACK_ENVIRONMENT;
    else process.env.FYSTACK_ENVIRONMENT = previous.environment;
    if (previous.key === undefined) delete process.env.FYSTACK_API_KEY;
    else process.env.FYSTACK_API_KEY = previous.key;
    if (previous.secret === undefined) delete process.env.FYSTACK_API_SECRET;
    else process.env.FYSTACK_API_SECRET = previous.secret;
    if (previous.workspace === undefined) delete process.env.FYSTACK_WORKSPACE_ID;
    else process.env.FYSTACK_WORKSPACE_ID = previous.workspace;
    if (previous.organization === undefined) delete process.env.FYSTACK_ORGANIZATION_ID;
    else process.env.FYSTACK_ORGANIZATION_ID = previous.organization;
  }
});

test("Fystack network catalogue accepts only a successful data array", async () => {
  const previousEnvironment = process.env.FYSTACK_ENVIRONMENT;
  const originalFetch = globalThis.fetch;
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    let requestedUrl = "";
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      requestedUrl = String(input);
      assert.equal(init?.method, "GET");
      return new Response(JSON.stringify({
        success: true,
        data: [{ network: "BTC_TESTNET", asset: "BTC" }],
      }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;

    const result = await new FystackService().getNetworks() as {
      success: boolean;
      data: Array<{ network: string; asset: string }>;
    };
    assert.equal(requestedUrl, "https://api.enterprise-sandbox.fystack.io/api/v1/networks");
    assert.equal(result.success, true);
    assert.deepEqual(result.data, [{ network: "BTC_TESTNET", asset: "BTC" }]);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousEnvironment === undefined) delete process.env.FYSTACK_ENVIRONMENT;
    else process.env.FYSTACK_ENVIRONMENT = previousEnvironment;
  }
});

test("Fystack network catalogue rejects an invalid provider payload", async () => {
  const previousEnvironment = process.env.FYSTACK_ENVIRONMENT;
  const originalFetch = globalThis.fetch;
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    globalThis.fetch = (async () => new Response(JSON.stringify({
      success: false,
      data: {},
    }), { status: 200, headers: { "content-type": "application/json" } })) as typeof fetch;
    await assert.rejects(
      () => new FystackService().getNetworks(),
      ServiceUnavailableException,
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (previousEnvironment === undefined) delete process.env.FYSTACK_ENVIRONMENT;
    else process.env.FYSTACK_ENVIRONMENT = previousEnvironment;
  }
});


test("Fystack wallet listing signs the exact Sandbox workspace path and validates the response", async () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
  };
  const originalFetch = globalThis.fetch;
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    process.env.FYSTACK_API_KEY = "sandbox-key";
    process.env.FYSTACK_API_SECRET = "sandbox-secret";
    process.env.FYSTACK_WORKSPACE_ID = "workspace_123";
    let requestedUrl = "";
    let requestHeaders: Headers | undefined;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      requestedUrl = String(input);
      requestHeaders = new Headers(init?.headers);
      assert.equal(init?.method, "GET");
      return new Response(JSON.stringify([{ id: "wallet-1", name: "AION X Sandbox" }]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const result = await new FystackService().getWallets();
    assert.equal(requestedUrl, "https://api.enterprise-sandbox.fystack.io/api/v1/workspaces/workspace_123/wallets");
    assert.equal(requestHeaders?.get("ACCESS-API-KEY"), "sandbox-key");
    const timestamp = requestHeaders?.get("ACCESS-TIMESTAMP");
    assert.ok(timestamp);
    assert.equal(
      requestHeaders?.get("ACCESS-SIGN"),
      createFystackHmacSignature("sandbox-secret", "GET", "/api/v1/workspaces/workspace_123/wallets", timestamp!),
    );
    assert.deepEqual(result, [{ id: "wallet-1", name: "AION X Sandbox" }]);
  } finally {
    globalThis.fetch = originalFetch;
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

test("Fystack wallet listing fails closed when credentials are missing", async () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
  };
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    delete process.env.FYSTACK_API_KEY;
    delete process.env.FYSTACK_API_SECRET;
    delete process.env.FYSTACK_WORKSPACE_ID;
    await assert.rejects(() => new FystackService().getWallets(), ServiceUnavailableException);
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


test("Fystack wallet balance reads sign the exact wallet path and validate data", async () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
  };
  const originalFetch = globalThis.fetch;
  const walletId = "c2b71329-34c9-45aa-89d3-ddde8b15dec5";
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    process.env.FYSTACK_API_KEY = "sandbox-key";
    process.env.FYSTACK_API_SECRET = "sandbox-secret";
    process.env.FYSTACK_WORKSPACE_ID = "workspace_123";
    let requestedUrl = "";
    let requestHeaders: Headers | undefined;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      requestedUrl = String(input);
      requestHeaders = new Headers(init?.headers);
      return new Response(JSON.stringify({ success: true, data: [{ symbol: "BTC", balance: "0.25" }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
    const result = await new FystackService().getWalletBalances(walletId);
    const path = `/api/v1/wallets/${walletId}/balances`;
    assert.equal(requestedUrl, `https://api.enterprise-sandbox.fystack.io${path}`);
    const timestamp = requestHeaders?.get("ACCESS-TIMESTAMP");
    assert.ok(timestamp);
    assert.equal(
      requestHeaders?.get("ACCESS-SIGN"),
      createFystackHmacSignature("sandbox-secret", "GET", path, timestamp!),
    );
    assert.deepEqual(result, [{ symbol: "BTC", balance: "0.25" }]);
  } finally {
    globalThis.fetch = originalFetch;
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


test("Fystack wallet balance reads reject malformed wallet identifiers before network access", async () => {
  const previous = {
    environment: process.env.FYSTACK_ENVIRONMENT,
    key: process.env.FYSTACK_API_KEY,
    secret: process.env.FYSTACK_API_SECRET,
    workspace: process.env.FYSTACK_WORKSPACE_ID,
  };
  try {
    process.env.FYSTACK_ENVIRONMENT = "sandbox";
    process.env.FYSTACK_API_KEY = "sandbox-key";
    process.env.FYSTACK_API_SECRET = "sandbox-secret";
    process.env.FYSTACK_WORKSPACE_ID = "workspace_123";
    await assert.rejects(
      () => new FystackService().getWalletBalances("../wallets"),
      BadRequestException,
    );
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
