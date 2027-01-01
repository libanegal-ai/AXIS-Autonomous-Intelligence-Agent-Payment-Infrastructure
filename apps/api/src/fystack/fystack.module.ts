import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { FystackController } from "./fystack.controller";
import { FystackService } from "./fystack.service";

@Module({
  imports: [AuthModule],
  controllers: [FystackController],
  providers: [FystackService],
  exports: [FystackService],
})
export class FystackModule {}
