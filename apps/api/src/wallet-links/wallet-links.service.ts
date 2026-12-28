import { BadRequestException, ConflictException, HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { Prisma as PrismaClientTypes } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { getWalletLinkDomain } from "./wallet-link-domain";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const NETWORK = "stellar-testnet";
const CHALLENGE_RATE_LIMIT = 5;
const VERIFY_RATE_LIMIT = 10;

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

@Injectable()
export class WalletLinksService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private async withSerializableRetry<T>(operation: (tx: PrismaClientTypes.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: PrismaClientTypes.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if ((error as { code?: string }).code !== "P2034" || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
      }
    }
    throw new Error("Serializable transaction retry limit reached.");
  }

  private async enforceRateLimit(userId: string, organizationId: string, action: string, limit: number): Promise<void> {
    const keyHash = sha256([userId, organizationId, action].join(":"));
    const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    const rows = await this.prisma.$queryRawUnsafe<Array<{ request_count: number }>>(
      `WITH cleanup AS (
        DELETE FROM "wallet_link_rate_limits"
        WHERE "window_start" < CURRENT_TIMESTAMP - INTERVAL '24 hours'
      )
      INSERT INTO "wallet_link_rate_limits" ("key_hash", "window_start", "request_count")
      VALUES ($1, $2, 1)
      ON CONFLICT ("key_hash", "window_start")
      DO UPDATE SET "request_count" = "wallet_link_rate_limits"."request_count" + 1
      RETURNING "request_count"`,
      keyHash,
      windowStart,
    );
    if (!rows[0] || Number(rows[0].request_count) > limit) {
      throw new HttpException("Wallet-link request limit exceeded. Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async createChallenge(input: {
    userId: string; organizationId: string; publicAddress: string; network: string;
    ipAddress?: string; userAgent?: string;
  }) {
    await this.enforceRateLimit(input.userId, input.organizationId, "challenge", CHALLENGE_RATE_LIMIT);
    if (input.network !== NETWORK) throw new BadRequestException("Only Stellar Testnet is enabled for this demo.");
    let rawPublicKey: Buffer;
    try { rawPublicKey = Buffer.from(StrKey.decodeEd25519PublicKey(input.publicAddress)); }
    catch { throw new BadRequestException("A valid Stellar public address is required."); }
    if (rawPublicKey.length !== 32) throw new BadRequestException("Invalid Stellar public key.");

    const nonce = randomBytes(32).toString("base64url");
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + CHALLENGE_TTL_MS);
    const message = [
      "AION X WALLET LINK PROOF",
      `Domain: ${getWalletLinkDomain(process.env.WALLET_LINK_DOMAIN, process.env.NODE_ENV)}`,
      `User: ${input.userId}`,
      `Organization: ${input.organizationId}`,
      `Network: ${NETWORK}`,
      `Address: ${input.publicAddress}`,
      `Nonce: ${nonce}`,
      `Issued At: ${issuedAt.toISOString()}`,
      `Expiration Time: ${expiresAt.toISOString()}`,
      "Purpose: Prove control of this wallet address. This is not a payment authorization."
    ].join("\n");

    await this.withSerializableRetry(async (tx) => {
      await tx.walletLinkChallenge.create({
        data: {
          organizationId: input.organizationId, userId: input.userId, network: NETWORK,
          publicAddress: input.publicAddress, challengeHash: sha256(message), expiresAt,
        },
      });
      await this.audit.recordWithinTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "WALLET_LINK_CHALLENGE_CREATED", resourceType: "WALLET_LINK_CHALLENGE",
        metadata: { network: NETWORK, publicAddress: input.publicAddress, expiresAt: expiresAt.toISOString() },
        ipAddress: input.ipAddress, userAgent: input.userAgent,
      });
    });

    return { message, network: NETWORK, publicAddress: input.publicAddress, expiresAt: expiresAt.toISOString() };
  }

  async verifyChallenge(input: {
    userId: string; organizationId: string; message: string; signature: string;
    ipAddress?: string; userAgent?: string;
  }) {
    if (input.message.length > 2048 || input.signature.length > 256) throw new BadRequestException("Invalid wallet proof payload.");
    await this.enforceRateLimit(input.userId, input.organizationId, "verify", VERIFY_RATE_LIMIT);
    const lines = input.message.split("\n");
    const field = (prefix: string) => lines.find((line) => line.startsWith(prefix))?.slice(prefix.length);
    const publicAddress = field("Address: ");
    const network = field("Network: ");
    if (lines[0] !== "AION X WALLET LINK PROOF" || field("Domain: ") !== getWalletLinkDomain(process.env.WALLET_LINK_DOMAIN, process.env.NODE_ENV) ||
        field("User: ") !== input.userId || field("Organization: ") !== input.organizationId ||
        network !== NETWORK || !publicAddress || !field("Nonce: ") ||
        !field("Issued At: ") || !field("Expiration Time: ") ||
        !lines.includes("Purpose: Prove control of this wallet address. This is not a payment authorization.")) {
      throw new UnauthorizedException("Wallet proof does not match this account.");
    }

    let key: Buffer;
    let signatureBytes: Buffer;
    try {
      key = Buffer.from(StrKey.decodeEd25519PublicKey(publicAddress));
      if (/^[0-9a-f]{128}$/iu.test(input.signature)) signatureBytes = Buffer.from(input.signature, "hex");
      else {
        signatureBytes = Buffer.from(input.signature, "base64");
        if (signatureBytes.toString("base64") !== input.signature) throw new Error("Non-canonical base64");
      }
    } catch { throw new BadRequestException("Invalid Stellar address or signature encoding."); }
    if (key.length !== 32 || signatureBytes.length !== 64) throw new BadRequestException("Invalid Stellar signature.");
    const publicKeypair = Keypair.fromPublicKey(publicAddress);
    if (!publicKeypair.verifyMessage(input.message, signatureBytes)) {
      throw new UnauthorizedException("Wallet SEP-53 message signature verification failed.");
    }

    const challengeHash = sha256(input.message);
    const now = new Date();
    try {
      return await this.withSerializableRetry(async (tx) => {
        const consumed = await tx.walletLinkChallenge.updateMany({
          where: {
            challengeHash, userId: input.userId, organizationId: input.organizationId,
            network: NETWORK, publicAddress, consumedAt: null, expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) throw new UnauthorizedException("Challenge expired, already used, or not found.");
        const reactivated = await tx.connectedWallet.updateMany({
          where: {
            network: NETWORK, publicAddress, organizationId: input.organizationId,
            userId: input.userId, status: "REVOKED",
          },
          data: { status: "VERIFIED", verifiedAt: now, revokedAt: null },
        });
        const linked = reactivated.count === 1
          ? await tx.connectedWallet.findUnique({
              where: { network_publicAddress: { network: NETWORK, publicAddress } },
              select: { id: true, network: true, publicAddress: true, status: true, verifiedAt: true },
            })
          : await tx.connectedWallet.create({
              data: {
                organizationId: input.organizationId, userId: input.userId,
                network: NETWORK, publicAddress, status: "VERIFIED", verifiedAt: now,
              },
              select: { id: true, network: true, publicAddress: true, status: true, verifiedAt: true },
            });
        if (!linked) throw new ConflictException("Revoked wallet record could not be reactivated.");
        await this.audit.recordWithinTransaction(tx, {
          organizationId: input.organizationId, actorUserId: input.userId,
          action: "WALLET_LINK_VERIFIED", resourceType: "CONNECTED_WALLET", resourceId: linked.id,
          metadata: { network: NETWORK, publicAddress }, ipAddress: input.ipAddress, userAgent: input.userAgent,
        });
        return linked;
      });
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof HttpException) throw error;
      if ((error as { code?: string }).code === "P2002") throw new ConflictException("This wallet address is already linked.");
      throw error;
    }
  }

  async list(userId: string, organizationId: string) {
    return this.prisma.connectedWallet.findMany({
      where: { userId, organizationId, status: { not: "REVOKED" } },
      select: { id: true, network: true, publicAddress: true, provider: true, status: true, verifiedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async revoke(userId: string, organizationId: string, id: string) {
    return this.withSerializableRetry(async (tx) => {
      const result = await tx.connectedWallet.updateMany({
        where: { id, userId, organizationId, status: "VERIFIED" },
        data: { status: "REVOKED", revokedAt: new Date() },
      });
      if (result.count !== 1) throw new UnauthorizedException("Verified wallet link not found.");
      await this.audit.recordWithinTransaction(tx, {
        organizationId, actorUserId: userId, action: "WALLET_LINK_REVOKED",
        resourceType: "CONNECTED_WALLET", resourceId: id,
      });
      return { revoked: true };
    });
  }
}