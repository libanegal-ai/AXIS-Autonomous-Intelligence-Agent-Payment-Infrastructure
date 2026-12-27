import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { ConnectService } from "./connect.service";

type OrgRequest = {
  organizationContext: {
    organizationId: string;
    organizationName: string;
    role: string;
  };
};

@Controller("connect")
@UseGuards(OrganizationAccessGuard)
export class ConnectController {
  constructor(@Inject(ConnectService) private readonly connect: ConnectService) {}

  @Get("catalog")
  catalog(@Req() req: OrgRequest) {
    return this.connect.getCatalog(req.organizationContext);
  }
}
