import { Body, ConflictException, Controller, Headers, Ip, Post } from "@nestjs/common";
import { BootstrapService } from "./bootstrap.service";

@Controller("bootstrap")
export class BootstrapController {
  constructor(private readonly bootstrap: BootstrapService) {}

  @Post("owner")
  createFirstOwner(
    @Headers("x-aion-x-bootstrap-secret") secret: string | undefined,
    @Headers("user-agent") userAgent: string | undefined,
    @Ip() ipAddress: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    if (
      typeof body?.email !== "string" ||
      typeof body?.password !== "string" ||
      typeof body?.organizationName !== "string" ||
      typeof body?.organizationSlug !== "string"
    ) {
      throw new ConflictException("email, password, organizationName and organizationSlug are required strings.");
    }
    return this.bootstrap.bootstrapOwner(
      secret,
      {
        email: body.email,
        password: body.password,
        organizationName: body.organizationName,
        organizationSlug: body.organizationSlug,
      },
      ipAddress,
      userAgent,
    );
  }
}
