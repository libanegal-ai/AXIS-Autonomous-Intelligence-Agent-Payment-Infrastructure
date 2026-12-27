import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthService } from "./auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { hasMinimumRole, MembershipRole } from "./role-policy";

export const MINIMUM_ROLE_KEY = "aionx:minimum-role";
type RequestWithOrganization = {
  headers: Record<string, string | string[] | undefined>;
  organizationContext?: {
    userId: string;
    organizationId: string;
    role: MembershipRole;
    organizationName: string;
    organizationSlug: string;
  };
};

@Injectable()
export class OrganizationAccessGuard implements CanActivate {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(Reflector) private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithOrganization>();
    const authorization = request.headers.authorization;
    const organizationHeader = request.headers["x-organization-id"];
    const tokenMatch = typeof authorization === "string"
      ? authorization.match(/^Bearer ([A-Za-z0-9_-]{40,200})$/u)
      : null;
    if (!tokenMatch?.[1]) throw new UnauthorizedException("Authentication required.");

    const organizationId = typeof organizationHeader === "string" ? organizationHeader : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(organizationId)) {
      throw new UnauthorizedException("A valid X-Organization-Id header is required.");
    }

    const user = await this.auth.authenticate(tokenMatch[1]);
    const membership = await this.prisma.membership.findUnique({
      where: { organizationId_userId: { organizationId, userId: user.id } },
      select: {
        role: true,
        organization: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!membership) throw new ForbiddenException("You are not a member of this organization.");

    const minimumRole = this.reflector.getAllAndOverride<MembershipRole>(
      MINIMUM_ROLE_KEY,
      [context.getHandler(), context.getClass()],
    ) ?? "VIEWER";
    if (!hasMinimumRole(membership.role, minimumRole)) {
      throw new ForbiddenException("Your organization role does not permit this action.");
    }

    request.organizationContext = {
      userId: user.id,
      organizationId: membership.organization.id,
      role: membership.role,
      organizationName: membership.organization.name,
      organizationSlug: membership.organization.slug,
    };
    return true;
  }
}
