import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { TreasuryController } from "./treasury.controller";
import { TreasuryService } from "./treasury.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [TreasuryController],
  providers: [TreasuryService],
})
export class TreasuryModule {}
