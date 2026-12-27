const DEVELOPMENT_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"] as const;

/** Parse an exact-origin allowlist. Production fails closed when it is not configured. */
export function getCorsAllowedOrigins(
  configured: string | undefined,
  nodeEnv: string | undefined,
): Set<string> {
  const origins = (configured ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of origins) {
    if (origin === "*" || !/^https?:\/\//u.test(origin)) {
      throw new Error("CORS_ALLOWED_ORIGINS must contain exact HTTP(S) origins; wildcards are forbidden.");
    }
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error("CORS_ALLOWED_ORIGINS contains an invalid origin.");
    }
    if (parsed.origin !== origin || parsed.username || parsed.password) {
      throw new Error("CORS_ALLOWED_ORIGINS entries must be canonical origins without paths or credentials.");
    }
  }

  if (origins.length === 0) {
    if (nodeEnv === "production") {
      throw new Error("CORS_ALLOWED_ORIGINS must be configured in production.");
    }
    return new Set(DEVELOPMENT_ORIGINS);
  }
  return new Set(origins);
}

export function isCorsOriginAllowed(origin: string | undefined, allowed: Set<string>): boolean {
  // Requests without an Origin header are non-browser clients and are not governed by browser CORS.
  return origin === undefined || allowed.has(origin);
}
