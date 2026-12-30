import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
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
      select: {
        id: true, organizationId: true, agentId: true, expiresAt: true, revokedAt: true,
        agent: { select: { status: true } },
      },
    });
    if (!credential || credential.revokedAt || credential.expiresAt <= new Date() || credential.agent.status !== "ACTIVE") {
      throw new UnauthorizedException("Agent credential is invalid, expired, revoked or inactive.");
    }

    request.agentCredentialContext = {
      organizationId: credential.organizationId,
      agentId: credential.agentId,
      credentialId: credential.id,
    };
    return true;
  }
}
