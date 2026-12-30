import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { hashOpaqueSecret } from "./credential-security";
import { PrismaService } from "../prisma/prisma.service";

type AgentCredentialRequest = {
  headers: Record<string, string | string[] | undefined>;
  agentCredentialContext?: { organizationId: string; agentId: string; credentialId: string };
};

@Injectable()
export class AgentCredentialGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AgentCredentialRequest>();
    const authorization = request.headers.authorization;
    const match = typeof authorization === "string"
      ? authorization.match(/^Bearer (aionx_agent_[A-Za-z0-9_-]{40,160})$/u)
      : null;
    if (!match?.[1]) throw new UnauthorizedException("Valid agent credential required.");

    const tokenHash = hashOpaqueSecret(match[1]);
    const credential = await this.prisma.agentCredential.findUnique({
      where: { tokenHash },
      select: { id: true, organizationId: true, agentId: true, expiresAt: true, revokedAt: true, agent: { select: { status: true } } },
    });
    const organizationHeader = request.headers["x-organization-id"];
    if (typeof organizationHeader === "string" && credential && organizationHeader !== credential.organizationId) {
      throw new UnauthorizedException("Agent credential does not belong to the selected organization.");
    }
    const now = new Date();
    if (!credential || credential.revokedAt || credential.expiresAt <= now || credential.agent.status !== "ACTIVE") {
      throw new UnauthorizedException("Agent credential is invalid, expired, revoked or inactive.");
    }

    // Serialize attempts across API instances and retain only the active one-minute window.
    const accepted = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${credential.id}, 0))`;
      const stillValid = await tx.agentCredential.findFirst({
        where: {
          id: credential.id, organizationId: credential.organizationId, agentId: credential.agentId,
          revokedAt: null, expiresAt: { gt: now },
        },
        select: { id: true },
      });
      const activeAgent = await tx.agent.findFirst({
        where: { id: credential.agentId, organizationId: credential.organizationId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!stillValid || !activeAgent) return false;

      const windowStart = new Date(now.getTime() - 60_000);
      await tx.agentCredentialRateLimitAttempt.deleteMany({
        where: { bucketKey: credential.id, createdAt: { lt: windowStart } },
      });
      const attempts = await tx.agentCredentialRateLimitAttempt.count({
        where: { bucketKey: credential.id, createdAt: { gte: windowStart } },
      });
      if (attempts >= 60) {
        throw new HttpException("Agent credential rate limit exceeded (60 requests per minute).", HttpStatus.TOO_MANY_REQUESTS);
      }
      await tx.agentCredentialRateLimitAttempt.create({ data: { bucketKey: credential.id } });
      await tx.agentCredential.update({ where: { id: credential.id }, data: { lastUsedAt: now } });
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (!accepted) throw new UnauthorizedException("Agent credential is no longer active.");
    request.agentCredentialContext = {
      organizationId: credential.organizationId,
      agentId: credential.agentId,
      credentialId: credential.id,
    };
    return true;
  }
}
