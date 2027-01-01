export function getCorsOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const defaultOrigins = env.NODE_ENV === "production" ? "" : "http://localhost:5173";
  const origins = (env.CORS_ORIGINS ?? defaultOrigins)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (env.NODE_ENV === "production" && origins.length === 0) {
    throw new Error("CORS_ORIGINS must contain explicit HTTPS origins in production.");
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error("CORS_ORIGINS contains an invalid origin.");
    }

    if (
      parsed.origin !== origin ||
      (env.NODE_ENV === "production" && parsed.protocol !== "https:")
    ) {
      throw new Error("CORS_ORIGINS must contain exact origins, without paths or trailing slashes.");
    }
  }

  return origins;
}
