import { Test } from "@nestjs/testing";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";

describe("AppController", () => {
  it("returns the AXIS foundation status", async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService]
    }).compile();

    const response = module.get(AppController).getStatus();
    expect(response).toEqual({
      name: "AXIS",
      status: "operational",
      phase: "foundation"
    });
  });
});
