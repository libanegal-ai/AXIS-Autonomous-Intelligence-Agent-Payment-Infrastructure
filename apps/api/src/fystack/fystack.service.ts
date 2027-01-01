import { Injectable, ServiceUnavailableException } from "@nestjs/common";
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
    credentialsConfigured: boolean;
    executionEnabled: false;
    productionBlocked: true;
    note: string;
  } {
    const credentialsConfigured = Boolean(
      process.env.FYSTACK_API_KEY?.trim() && process.env.FYSTACK_API_SECRET?.trim(),
    );
    const workspaceConfigured = Boolean(process.env.FYSTACK_WORKSPACE_ID?.trim());
    const sandboxExplicitlyEnabled = process.env.FYSTACK_ENVIRONMENT === "sandbox";
    return {
      provider: "fystack",
      environment: "sandbox",
      configured: sandboxExplicitlyEnabled && credentialsConfigured && workspaceConfigured,
      workspaceConfigured,
      credentialsConfigured,
      executionEnabled: false,
      productionBlocked: true,
      note: "Sandbox-only discovery. Wallet creation, signing, withdrawals and broadcasts are disabled.",
    };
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
