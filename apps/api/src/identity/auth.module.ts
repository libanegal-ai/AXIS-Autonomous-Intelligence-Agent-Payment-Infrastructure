import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { OrganizationController } from "./organization.controller";

@Module({
  controllers: [AuthController, OrganizationController],
  providers: [AuthService, OrganizationAccessGuard],
  exports: [AuthService],
})
export class AuthModule {}
