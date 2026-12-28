import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { PrismaModule } from "../prisma/prisma.module";
import { PaymentEngineController } from "./payment-engine.controller";
import { PaymentEngineService } from "./payment-engine.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PaymentEngineController],
  providers: [PaymentEngineService, OrganizationAccessGuard],
})
export class PaymentEngineModule {}
