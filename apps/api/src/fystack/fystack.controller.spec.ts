import { test } from "node:test";
import { strict as assert } from "node:assert";
import { UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../identity/auth.service";
import { FystackService } from "./fystack.service";
import { FystackController } from "./fystack.controller";

test("Fystack status rejects requests without a bearer session", async () => {
  const controller = new FystackController(
    {} as FystackService,
    { authenticate: async () => ({ id: "user-1", email: "user@example.test" }) } as unknown as AuthService,
  );
  await assert.rejects(() => controller.getStatus(), UnauthorizedException);
});

test("Fystack network catalogue rejects malformed bearer headers", async () => {
  const controller = new FystackController(
    {} as FystackService,
    { authenticate: async () => ({ id: "user-1", email: "user@example.test" }) } as unknown as AuthService,
  );
  await assert.rejects(() => controller.getNetworks("Basic invalid"), UnauthorizedException);
});

test("Fystack endpoints authenticate the bearer session before calling the provider", async () => {
  let authenticatedToken = "";
  let networksCalled = false;
  const fystack = {
    getNetworks: async () => {
      networksCalled = true;
      return { success: true, data: [] };
    },
  } as unknown as FystackService;
  const auth = {
    authenticate: async (token: string) => {
      authenticatedToken = token;
      return { id: "user-1", email: "user@example.test" };
    },
  } as unknown as AuthService;
  const controller = new FystackController(fystack, auth);

  const result = await controller.getNetworks("Bearer " + "a".repeat(40));

  assert.equal(authenticatedToken, "a".repeat(40));
  assert.equal(networksCalled, true);
  assert.deepEqual(result, { success: true, data: [] });
});
