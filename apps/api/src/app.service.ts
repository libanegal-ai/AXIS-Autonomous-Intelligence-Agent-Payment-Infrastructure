import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  getStatus() {
    return {
      name: "AXIS",
      status: "operational",
      phase: "foundation"
    };
  }
}
