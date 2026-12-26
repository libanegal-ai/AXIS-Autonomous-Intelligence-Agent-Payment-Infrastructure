import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { Test } from "@nestjs/testing";
import { Reflector } from "@nestjs/core";
import request from "supertest";
import { AuthService } from "../identity/auth.service";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { PrismaService } from "../prisma/prisma.service";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

const ORGANIZATION_ID = "11111111-1111-4111-8111-111111111111";
const TOKEN = "a".repeat(48);

let app: Awaited<ReturnType<Awaited<ReturnType<typeof Test.createTestingModule>>["createNestApplication"]>> | undefined;
let membershipExists = true;
const challengeCalls: Array<Record<string, unknown>> = [];

before(async () => {
  const moduleRef = await Test.createTestingModule({
    controllers: [WalletLinksController],
    providers: [
      OrganizationAccessGuard,
      Reflector,
      { provide: AuthService, useValue: { authenticate: async () => ({ id: "user-1" }) } },
      {
        provide: PrismaService,
        useValue: {
          membership: {
            findUnique: async () => membershipExists ? {
              role: "OPERATOR",
              organization: { id: ORGANIZATION_ID, name: "AION Test", slug: "aion-test" },
            } : null,
          },
        },
      },
      {
        provide: WalletLinksService,
        useValue: {
          createChallenge: async (input: Record<string, unknown>) => {
            challengeCalls.push(input);
            return { message: "signed challenge", network: "stellar-testnet" };
          },
          verifyChallenge: async () => ({ status: "VERIFIED" }),
          list: async () => [],
          revoke: async () => ({ revoked: true }),
        },
      },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  await app.init();
});

after(async () => {
  await app?.close();
});

test("wallet-link HTTP endpoint rejects unauthenticated requests", async () => {
  await request(app!.getHttpServer())
    .post("/wallet-links/challenges")
    .set("X-Organization-Id", ORGANIZATION_ID)
    .send({ publicAddress: "GTEST", network: "stellar-testnet" })
    .expect(401);
});

test("wallet-link HTTP endpoint rejects users without organization membership", async () => {
  membershipExists = false;
  await request(app!.getHttpServer())
    .post("/wallet-links/challenges")
    .set("Authorization", "Bearer " + TOKEN)
    .set("X-Organization-Id", ORGANIZATION_ID)
    .send({ publicAddress: "GTEST", network: "stellar-testnet" })
    .expect(403);
  membershipExists = true;
});

test("wallet-link HTTP endpoint validates request body", async () => {
  await request(app!.getHttpServer())
    .post("/wallet-links/challenges")
    .set("Authorization", "Bearer " + TOKEN)
    .set("X-Organization-Id", ORGANIZATION_ID)
    .send({ publicAddress: 123, network: "stellar-testnet" })
    .expect(400);
});

test("wallet-link HTTP endpoint passes authenticated organization context to the service", async () => {
  await request(app!.getHttpServer())
    .post("/wallet-links/challenges")
    .set("Authorization", "Bearer " + TOKEN)
    .set("X-Organization-Id", ORGANIZATION_ID)
    .send({ publicAddress: "GTEST", network: "stellar-testnet" })
    .expect(201)
    .expect(({ body }) => assert.equal(body.message, "signed challenge"));

  assert.equal(challengeCalls.length, 1);
  assert.equal(challengeCalls[0]?.userId, "user-1");
  assert.equal(challengeCalls[0]?.organizationId, ORGANIZATION_ID);
  assert.equal(challengeCalls[0]?.publicAddress, "GTEST");
});
