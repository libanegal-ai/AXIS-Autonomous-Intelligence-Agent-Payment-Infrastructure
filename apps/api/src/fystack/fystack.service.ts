import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { createHmac } from "node:crypto";

const SANDBOX_BASE_URL = "https://api.enterprise-sandbox.fystack.io/api/v1";
const PRODUCTION_BASE_URL = "https://api.fystack.io/api/v1";

export type FystackEnvironment = "sandbox" | "production";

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
  private get environment(): FystackEnvironment {
    return process.env.FYSTACK_ENVIRONMENT === "production" ? "production" : "sandbox";
  }

  private get baseUrl(): string {
    return this.environment === "production" ? PRODUCTION_BASE_URL : SANDBOX_BASE_URL;
  }

  getStatus(): {
    provider: "fystack";
    environment: FystackEnvironment;
    configured: boolean;
    workspaceConfigured: boolean;
    credentialsConfigured: boolean;
    executionEnabled: false;
    note: string;
  } {
    const credentialsConfigured = Boolean(process.env.FYSTACK_API_KEY && process.env.FYSTACK_API_SECRET);
    const workspaceConfigured = Boolean(process.env.FYSTACK_WORKSPACE_ID);
    return {
      provider: "fystack",
      environment: this.environment,
      configured: credentialsConfigured && workspaceConfigured,
      workspaceConfigured,
      credentialsConfigured,
      executionEnabled: false,
      note: "Read-only integration stage. No wallet creation, signing, withdrawal or broadcast is enabled.",
    };
  }

  async getNetworks(): Promise<unknown> {
    try {
      const response = await fetch(`${this.baseUrl}/networks`, {
        method: "GET",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        throw new Error(`Fystack networks request failed with HTTP ${response.status}`);
      }
      return await response.json() as unknown;
    } catch {
      throw new ServiceUnavailableException("Fystack network catalogue is temporarily unavailable.");
    }
  }
}
