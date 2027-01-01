import { Controller, Get } from "@nestjs/common";
import { FystackService } from "./fystack.service";

@Controller("fystack")
export class FystackController {
  constructor(private readonly fystack: FystackService) {}

  @Get("status")
  getStatus() {
    return this.fystack.getStatus();
  }

  @Get("networks")
  getNetworks() {
    return this.fystack.getNetworks();
  }
}
