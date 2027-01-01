import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { createHmac } from "node:crypto";

const SANDBOX_BASE_URL = "https://api.enterprise-sandbox.fystack.io/api/v1";
const REQUEST_TIMEOUT_MS = 10_000;

export function createFystackHmacSignature(
  apiSecret: string,
  method: string,
  path: string,
  timestamp: string,
  body = "",
): string {
  const canonical = `method=${method.toUpperCase()}&path=${path}&timestamp=${timestamp}&body=${body}`;
  const hexDigest = createHmac("sha256", apiSecret).update(canonical, "utf8").digest("hex");
  return Buffer.from(hexDigest, "utf8").toString("base64");
}

@Injectable()
export class FystackService {
  private assertSandboxOnly(): void {
    const environment = process.env.FYSTACK_ENVIRONMENT;
    if (environment !== "sandbox") {
      throw new ServiceUnavailableException(
        "Fystack is disabled until FYSTACK_ENVIRONMENT is explicitly set to sandbox.",
      );
    }
  }

  getStatus(): {
    provider: "fystack";
    environment: "sandbox";
    configured: boolean;
    workspaceConfigured: boolean;
    organizationConfigured: boolean;
    credentialsConfigured: boolean;
    executionEnabled: false;
    productionBlocked: true;
    note: string;
  } {
    const credentialsConfigured = Boolean(
      process.env.FYSTACK_API_KEY?.trim() && process.env.FYSTACK_API_SECRET?.trim(),
    );
    const workspaceConfigured = Boolean(process.env.FYSTACK_WORKSPACE_ID?.trim());
    const organizationConfigured = Boolean(process.env.FYSTACK_ORGANIZATION_ID?.trim());
    const sandboxExplicitlyEnabled = process.env.FYSTACK_ENVIRONMENT === "sandbox";
    return {
      provider: "fystack",
      environment: "sandbox",
      configured: sandboxExplicitlyEnabled && credentialsConfigured && workspaceConfigured && organizationConfigured,
      workspaceConfigured,
      organizationConfigured,
      credentialsConfigured,
      executionEnabled: false,
      productionBlocked: true,
      note: "Sandbox-only discovery. Wallet creation, signing, withdrawals and broadcasts are disabled.",
    };
  }

  async getWallets(): Promise<unknown[]> {
    this.assertSandboxOnly();
    const apiKey = process.env.FYSTACK_API_KEY?.trim();
    const apiSecret = process.env.FYSTACK_API_SECRET?.trim();
    const workspaceId = process.env.FYSTACK_WORKSPACE_ID?.trim();
    if (!apiKey || !apiSecret || !workspaceId) {
      throw new ServiceUnavailableException("Fystack Sandbox workspace credentials are not configured.");
    }
    if (!/^[A-Za-z0-9_-]{1,128}$/u.test(workspaceId)) {
      throw new ServiceUnavailableException("Fystack workspace configuration is invalid.");
    }

    const path = `/api/v1/workspaces/${workspaceId}/wallets`;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createFystackHmacSignature(apiSecret, "GET", path, timestamp);
    try {
      const response = await fetch(`${SANDBOX_BASE_URL}/workspaces/${workspaceId}/wallets`, {
        method: "GET",
        headers: {
          accept: "application/json",
          "ACCESS-API-KEY": apiKey,
          "ACCESS-TIMESTAMP": timestamp,
          "ACCESS-SIGN": signature,
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Fystack wallet list returned HTTP ${response.status}`);
      }
      const payload: unknown = await response.json();
      if (Array.isArray(payload)) return payload;
      if (
        typeof payload === "object" &&
        payload !== null &&
        "success" in payload &&
        payload.success === true &&
        "data" in payload &&
        Array.isArray(payload.data)
      ) {
        return payload.data;
      }
      throw new Error("Fystack returned an unexpected wallet-list response.");
    } catch {
      throw new ServiceUnavailableException(
        "Fystack Sandbox wallet list is unavailable or returned an invalid response.",
      );
    }
  }

  async getWalletBalances(walletId: string): Promise<unknown[]> {
    this.assertSandboxOnly();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(walletId)) {
      throw new BadRequestException("Fystack wallet identifier is invalid.");
    }
    const apiKey = process.env.FYSTACK_API_KEY?.trim();
    const apiSecret = process.env.FYSTACK_API_SECRET?.trim();
    if (!apiKey || !apiSecret || !process.env.FYSTACK_WORKSPACE_ID?.trim()) {
      throw new ServiceUnavailableException("Fystack Sandbox workspace credentials are not configured.");
    }
    const path = `/api/v1/wallets/${walletId}/balances`;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createFystackHmacSignature(apiSecret, "GET", path, timestamp);
    try {
      const response = await fetch(`${SANDBOX_BASE_URL}/wallets/${walletId}/balances`, {
        method: "GET",
        headers: {
          accept: "application/json",
          "ACCESS-API-KEY": apiKey,
          "ACCESS-TIMESTAMP": timestamp,
          "ACCESS-SIGN": signature,
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Fystack wallet balances returned HTTP ${response.status}`);
      const payload: unknown = await response.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "success" in payload &&
        payload.success === true &&
        "data" in payload &&
        Array.isArray(payload.data)
      ) {
        return payload.data;
      }
      throw new Error("Fystack returned an unexpected wallet-balances response.");
    } catch {
      throw new ServiceUnavailableException(
        "Fystack Sandbox wallet balances are unavailable or returned an invalid response.",
      );
    }
  }

  async getNetworks(): Promise<unknown> {
    this.assertSandboxOnly();
    try {
      const response = await fetch(`${SANDBOX_BASE_URL}/networks`, {
        method: "GET",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Fystack network catalogue returned HTTP ${response.status}`);
      }
      const payload: unknown = await response.json();
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("success" in payload) ||
        payload.success !== true ||
        !("data" in payload) ||
        !Array.isArray(payload.data)
      ) {
        throw new Error("Fystack returned an unexpected network catalogue response.");
      }
      return payload;
    } catch {
      throw new ServiceUnavailableException(
        "Fystack Sandbox network catalogue is unavailable or returned an invalid response.",
      );
    }
  }
}
