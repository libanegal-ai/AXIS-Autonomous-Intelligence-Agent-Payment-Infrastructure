import { Module } from "@nestjs/common";
import { FystackController } from "./fystack.controller";
import { FystackService } from "./fystack.service";

@Module({
  controllers: [FystackController],
  providers: [FystackService],
  exports: [FystackService],
})
export class FystackModule {}
