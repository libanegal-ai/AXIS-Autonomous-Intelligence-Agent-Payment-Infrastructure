import {
  CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException,
} from "@nestjs/common";
import { AgentCredentialsService } from "./agent-credentials.service";

type AgentRequest = {
  headers: Record<string, string | string[] | undefined>;
  params: Record<string, string | undefined>;
  agentContext?: {
    credentialId: string; organizationId: string; agentId: string; sponsorUserId: string;
  };
};

@Injectable()
export class AgentRuntimeGuard implements CanActivate {
  constructor(@Inject(AgentCredentialsService) private readonly credentials: AgentCredentialsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AgentRequest>();
    const authorization = request.headers.authorization;
    const organizationHeader = request.headers["x-organization-id"];
    const tokenMatch = typeof authorization === "string"
      ? authorization.match(/^Bearer (aiox_agent_[A-Za-z0-9_-]{40,200})$/u)
      : null;
    if (!tokenMatch?.[1]) throw new UnauthorizedException("Agent authentication required.");
    const organizationId = typeof organizationHeader === "string" ? organizationHeader : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(organizationId)) {
      throw new UnauthorizedException("A valid X-Organization-Id header is required.");
    }
    const identity = await this.credentials.authenticate(tokenMatch[1], organizationId);
    if (request.params.agentId !== identity.agentId) throw new UnauthorizedException("Credential is not valid for this agent.");
    request.agentContext = identity;
    return true;
  }
}
