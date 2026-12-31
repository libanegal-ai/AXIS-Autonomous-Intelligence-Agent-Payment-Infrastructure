import { InternalServerErrorException } from "@nestjs/common";

export type WalletLinkEnvironment = {
  NODE_ENV?: string;
  WALLET_LINK_DOMAIN?: string;
  CORS_ORIGINS?: string;
};

/** Resolve one canonical browser origin; production never falls back to localhost. */
export function resolveWalletLinkOrigin(environment: WalletLinkEnvironment = process.env): string {
  const configured = environment.WALLET_LINK_DOMAIN?.trim();
  if (!configured) {
    if (environment.NODE_ENV === "production") {
      throw new InternalServerErrorException("WALLET_LINK_DOMAIN must be configured in production.");
    }
    return "http://localhost:5173";
  }

  let parsed: URL;
  try {
    parsed = new URL(configured);
  } catch {
    throw new InternalServerErrorException("WALLET_LINK_DOMAIN must be a canonical absolute origin.");
  }
  const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (
    !["https:", ...(environment.NODE_ENV === "production" ? [] : ["http:"])].includes(parsed.protocol) ||
    (environment.NODE_ENV === "production" && !parsed.protocol.startsWith("https")) ||
    (!isLocal && parsed.protocol !== "https:") ||
    parsed.username !== "" || parsed.password !== "" ||
    parsed.pathname !== "/" || parsed.search !== "" || parsed.hash !== "" ||
    parsed.hostname.endsWith(".")
  ) {
    throw new InternalServerErrorException("WALLET_LINK_DOMAIN must be a canonical HTTPS origin (HTTP localhost only in development).");
  }
  const origin = parsed.origin;
  const configuredOrigins = (environment.CORS_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const allowedOrigins = configuredOrigins.map((item) => {
    try { return new URL(item).origin; } catch { return ""; }
  });
  if (!allowedOrigins.includes(origin)) {
    throw new InternalServerErrorException("WALLET_LINK_DOMAIN must also be present in CORS_ORIGINS.");
  }
  return origin;
}
