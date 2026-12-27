/** Resolve the host bound into wallet-link proof messages. Production must configure the public frontend host. */
export function getWalletLinkDomain(configured: string | undefined, nodeEnv: string | undefined): string {
  const domain = configured?.trim() ?? "";
  if (!domain) {
    if (nodeEnv === "production") {
      throw new Error("WALLET_LINK_DOMAIN must be configured in production.");
    }
    return "localhost:5173";
  }

  let parsed: URL;
  try {
    parsed = new URL("https://" + domain);
  } catch {
    throw new Error("WALLET_LINK_DOMAIN must be a hostname, optionally with a port, and must not include a scheme or path.");
  }
  if (
    parsed.host !== domain ||
    parsed.pathname !== "/" ||
    parsed.search !== "" ||
    parsed.hash !== "" ||
    parsed.username !== "" ||
    parsed.password !== ""
  ) {
    throw new Error("WALLET_LINK_DOMAIN must be a canonical hostname, optionally with a port, without scheme, path or credentials.");
  }
  return parsed.host;
}
