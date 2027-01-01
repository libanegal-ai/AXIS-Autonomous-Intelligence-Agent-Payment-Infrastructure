import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

function getCorsOrigins(): string[] {
  const defaultOrigins = process.env.NODE_ENV === "production" ? "" : "http://localhost:5173";
  const origins = (process.env.CORS_ORIGINS ?? defaultOrigins)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV === "production" && origins.length === 0) {
    throw new Error("CORS_ORIGINS must contain explicit HTTPS origins in production.");
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error("CORS_ORIGINS contains an invalid origin.");
    }

    const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (
      parsed.origin !== origin ||
      (process.env.NODE_ENV === "production" && parsed.protocol !== "https:" && !isLocal)
    ) {
      throw new Error("CORS_ORIGINS must contain exact origins, without paths or trailing slashes.");
    }
  }

  return origins;
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log"],
  });
  const http = app.getHttpAdapter().getInstance();

  http.disable("x-powered-by");
  if (process.env.NODE_ENV === "production") {
    // Render terminates TLS at its edge; trust only the single proxy hop.
    http.set("trust proxy", 1);
  }

  http.use((
    _request: object,
    response: { setHeader: (name: string, value: string) => void },
    next: () => void,
  ) => {
    response.setHeader("X-Request-Id", randomUUID());
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    response.setHeader("Cache-Control", "no-store");
    if (process.env.NODE_ENV === "production") {
      response.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
    }
    next();
  });

  app.setGlobalPrefix("v1");
  app.enableCors({
    origin: getCorsOrigins(),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Organization-Id",
      "X-AION-X-BOOTSTRAP-SECRET",
      "Idempotency-Key",
    ],
    exposedHeaders: ["X-Request-Id"],
    credentials: false,
    maxAge: 600,
  });
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid TCP port.");
  }
  await app.listen(port, "0.0.0.0");
}

void bootstrap();
