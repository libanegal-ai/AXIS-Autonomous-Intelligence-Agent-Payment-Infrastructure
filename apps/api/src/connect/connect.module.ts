import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ConnectController } from "./connect.controller";
import { ConnectService } from "./connect.service";

@Module({
  imports: [PrismaModule],
  controllers: [ConnectController],
  providers: [ConnectService],
})
export class ConnectModule {}
