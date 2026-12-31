import { Module } from "@nestjs/common";
import { AuthModule } from "./auth.module";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

@Module({
  imports: [AuthModule],
  controllers: [WalletLinksController],
  providers: [WalletLinksService],
  exports: [WalletLinksService],
})
export class WalletLinksModule {}
