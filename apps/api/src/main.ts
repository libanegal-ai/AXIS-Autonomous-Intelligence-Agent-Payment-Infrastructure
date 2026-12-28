import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { getCorsAllowedOrigins, isCorsOriginAllowed } from "./cors-config";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
  const allowedOrigins = getCorsAllowedOrigins(
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.NODE_ENV,
  );
  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
      if (isCorsOriginAllowed(origin, allowedOrigins)) callback(null, true);
      else callback(null, false);
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Organization-Id", "Idempotency-Key"],
    credentials: false,
    maxAge: 600,
  });
  app.setGlobalPrefix("v1");
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();
