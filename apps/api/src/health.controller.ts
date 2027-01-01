import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Liveness: confirms that the Node/Nest process is responding.
  @Get()
  getHealth(): { status: string; service: string } {
    return { status: "ok", service: "aion-x-api" };
  }

  // Readiness: confirms that the API can reach its primary persistence dependency.
  @Get("ready")
  async getReadiness(): Promise<{
    status: string;
    service: string;
    dependencies: { database: string };
  }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: "ready",
        service: "aion-x-api",
        dependencies: { database: "ok" },
      };
    } catch {
      throw new ServiceUnavailableException({
        status: "not_ready",
        service: "aion-x-api",
        dependencies: { database: "unavailable" },
      });
    }
  }
}
