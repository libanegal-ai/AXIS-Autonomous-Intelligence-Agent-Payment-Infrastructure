import assert from "node:assert/strict";
import testCase from "node:test";
import { ServiceUnavailableException } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaService } from "./prisma/prisma.service";

testCase("health endpoint reports process liveness without querying dependencies", () => {
  const prisma = { $queryRaw: async () => { throw new Error("must not be called"); } };
  const controller = new HealthController(prisma as unknown as PrismaService);
  assert.deepEqual(controller.getHealth(), { status: "ok", service: "aion-x-api" });
});

testCase("readiness endpoint reports database availability", async () => {
  const prisma = { $queryRaw: async () => [{ "?column?": 1 }] };
  const controller = new HealthController(prisma as unknown as PrismaService);
  assert.deepEqual(await controller.getReadiness(), {
    status: "ready",
    service: "aion-x-api",
    dependencies: { database: "ok" },
  });
});

testCase("readiness endpoint fails closed when PostgreSQL is unavailable", async () => {
  const prisma = { $queryRaw: async () => { throw new Error("database unavailable"); } };
  const controller = new HealthController(prisma as unknown as PrismaService);
  await assert.rejects(
    () => controller.getReadiness(),
    (error: unknown) => error instanceof ServiceUnavailableException,
  );
});
