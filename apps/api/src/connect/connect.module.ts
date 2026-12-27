import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ConnectController } from "./connect.controller";
import { ConnectService } from "./connect.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ConnectController],
  providers: [ConnectService],
})
export class ConnectModule {}
