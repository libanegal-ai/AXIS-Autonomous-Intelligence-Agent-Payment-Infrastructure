/** Resolve the canonical host bound into SEP-53 wallet proof messages. */
export function getWalletLinkDomain(
  configured: string | undefined,
  nodeEnv: string | undefined,
  corsOrigins?: string,
): string {
  const domain = configured?.trim() ?? "";
  if (!domain) {
    if (nodeEnv === "production") throw new Error("WALLET_LINK_DOMAIN must be configured in production.");
    return "localhost:5173";
  }

  let parsed: URL;
  try { parsed = new URL("https://" + domain); }
  catch { throw new Error("WALLET_LINK_DOMAIN must be a canonical hostname, optionally with a port, without a scheme or path."); }

  const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (
    parsed.host !== domain ||
    parsed.pathname !== "/" ||
    parsed.search !== "" ||
    parsed.hash !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.hostname.endsWith(".") ||
    (nodeEnv === "production" && isLocal)
  ) {
    throw new Error("WALLET_LINK_DOMAIN must be a canonical public hostname; localhost is development-only.");
  }

  const canonicalOrigin = (nodeEnv === "production" ? "https://" : (isLocal ? "http://" : "https://")) + parsed.host;
  const allowedOrigins = (corsOrigins ?? (nodeEnv === "production" ? "" : "http://localhost:5173"))
    .split(",")
    .map((origin) => {
      try { return new URL(origin.trim()).origin; } catch { return ""; }
    });
  if (!allowedOrigins.includes(canonicalOrigin)) {
    throw new Error("The canonical WALLET_LINK_DOMAIN origin must also be listed in CORS_ORIGINS.");
  }
  return parsed.host;
}
