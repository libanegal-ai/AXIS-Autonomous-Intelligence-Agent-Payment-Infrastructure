import { test } from "node:test";
import { strict as assert } from "node:assert";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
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


test("Fystack wallet listing requires the organization mapped to the configured workspace", async () => {
  const previous = process.env.FYSTACK_ORGANIZATION_ID;
  process.env.FYSTACK_ORGANIZATION_ID = "org-a";
  try {
    const auth = {
      listOrganizations: async () => [{ id: "org-a", role: "OWNER" }],
    } as unknown as AuthService;
    let called = false;
    const fystack = {
      getWallets: async () => {
        called = true;
        return [{ id: "wallet-a" }];
      },
    } as unknown as FystackService;
    const controller = new FystackController(fystack, auth);

    await assert.rejects(
      () => controller.getWallets("Bearer " + "a".repeat(40), "org-b"),
      ForbiddenException,
    );
    assert.equal(called, false);

    const result = await controller.getWallets("Bearer " + "a".repeat(40), "org-a");
    assert.equal(called, true);
    assert.deepEqual(result, [{ id: "wallet-a" }]);
  } finally {
    if (previous === undefined) delete process.env.FYSTACK_ORGANIZATION_ID;
    else process.env.FYSTACK_ORGANIZATION_ID = previous;
  }
});

test("Fystack wallet listing rejects members without owner or admin role", async () => {
  const previous = process.env.FYSTACK_ORGANIZATION_ID;
  process.env.FYSTACK_ORGANIZATION_ID = "org-a";
  try {
    const auth = {
      listOrganizations: async () => [{ id: "org-a", role: "VIEWER" }],
    } as unknown as AuthService;
    const fystack = { getWallets: async () => [] } as unknown as FystackService;
    const controller = new FystackController(fystack, auth);
    await assert.rejects(
      () => controller.getWallets("Bearer " + "a".repeat(40), "org-a"),
      ForbiddenException,
    );
  } finally {
    if (previous === undefined) delete process.env.FYSTACK_ORGANIZATION_ID;
    else process.env.FYSTACK_ORGANIZATION_ID = previous;
  }
});


test("Fystack wallet balances require the same mapped organization owner/admin boundary", async () => {
  const previous = process.env.FYSTACK_ORGANIZATION_ID;
  process.env.FYSTACK_ORGANIZATION_ID = "org-a";
  try {
    const auth = {
      listOrganizations: async () => [{ id: "org-a", role: "ADMIN" }],
    } as unknown as AuthService;
    let requestedWalletId = "";
    const fystack = {
      getWalletBalances: async (walletId: string) => {
        requestedWalletId = walletId;
        return [{ symbol: "BTC", balance: "0.25" }];
      },
    } as unknown as FystackService;
    const controller = new FystackController(fystack, auth);
    const walletId = "c2b71329-34c9-45aa-89d3-ddde8b15dec5";

    await assert.rejects(
      () => controller.getWalletBalances(walletId, "Bearer " + "a".repeat(40), "org-b"),
      ForbiddenException,
    );
    assert.equal(requestedWalletId, "");

    const result = await controller.getWalletBalances(walletId, "Bearer " + "a".repeat(40), "org-a");
    assert.equal(requestedWalletId, walletId);
    assert.deepEqual(result, [{ symbol: "BTC", balance: "0.25" }]);
  } finally {
    if (previous === undefined) delete process.env.FYSTACK_ORGANIZATION_ID;
    else process.env.FYSTACK_ORGANIZATION_ID = previous;
  }
});
