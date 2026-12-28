import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { AgentCredentialService } from "./agent-credential.service";

type AgentRequest = {
  headers: Record<string, string | string[] | undefined>;
  agentContext?: { credentialId: string; organizationId: string; agentId: string };
};

@Injectable()
export class AgentCredentialGuard implements CanActivate {
  constructor(private readonly credentials: AgentCredentialService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AgentRequest>();
    const authorization = request.headers.authorization;
    const match = typeof authorization === "string" ? authorization.match(/^Bearer (aionx_agent_[A-Za-z0-9_-]{43})$/u) : null;
    if (!match?.[1]) throw new UnauthorizedException("Agent authentication required.");
    request.agentContext = await this.credentials.authenticate(match[1]);
    return true;
  }
}
