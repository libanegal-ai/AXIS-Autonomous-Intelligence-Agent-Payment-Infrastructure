import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "./audit.service";
import { getWalletLinkDomain } from "./wallet-link-domain";

const NETWORK = "stellar-testnet";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const CHALLENGE_LIMIT_PER_MINUTE = 5;
const VERIFY_LIMIT_PER_MINUTE = 10;
const MAX_MESSAGE_LENGTH = 2048;
const MAX_SIGNATURE_LENGTH = 256;

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function decodeSignature(value: string): Buffer {
  if (/^[0-9a-f]{128}$/iu.test(value)) return Buffer.from(value, "hex");
  const decoded = Buffer.from(value, "base64");
  if (decoded.toString("base64") !== value) throw new Error("Non-canonical signature encoding");
  return decoded;
}

@Injectable()
export class WalletLinksService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private async withSerializableRetry<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        const code = (error as { code?: string }).code;
        if ((code !== "P2034" && code !== "P2002") || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 15 * (attempt + 1)));
      }
    }
    throw new Error("Serializable wallet-link transaction retry limit reached.");
  }

  private async enforceRateLimit(userId: string, organizationId: string, action: string, limit: number): Promise<void> {
    const keyHash = sha256([userId, organizationId, action].join(":"));
    const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    const rows = await this.prisma.$queryRawUnsafe<Array<{ requestCount: number }>>(
      `WITH cleanup AS (
        DELETE FROM "wallet_link_rate_limits"
        WHERE "windowStart" < CURRENT_TIMESTAMP - INTERVAL '24 hours'
      )
      INSERT INTO "wallet_link_rate_limits" ("keyHash", "windowStart", "requestCount")
      VALUES ($1, $2, 1)
      ON CONFLICT ("keyHash", "windowStart")
      DO UPDATE SET "requestCount" = "wallet_link_rate_limits"."requestCount" + 1
      RETURNING "requestCount"`,
      keyHash,
      windowStart,
    );
    if (!rows[0] || Number(rows[0].requestCount) > limit) {
      throw new HttpException("Wallet-link request limit exceeded. Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async createChallenge(input: {
    userId: string;
    organizationId: string;
    address: string;
    network: string;
    label?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (input.network !== NETWORK) throw new BadRequestException("Only Stellar Testnet wallet linking is enabled.");
    let decoded: Buffer;
    try { decoded = Buffer.from(StrKey.decodeEd25519PublicKey(input.address)); }
    catch { throw new BadRequestException("A valid Stellar G... public address is required."); }
    if (decoded.length !== 32) throw new BadRequestException("Invalid Stellar public address.");
    const label = (input.label ?? "Stellar Testnet wallet").trim();
    if (!label || label.length > 80) throw new BadRequestException("Wallet label must contain 1-80 characters.");

    const domain = getWalletLinkDomain(process.env.WALLET_LINK_DOMAIN, process.env.NODE_ENV, process.env.CORS_ORIGINS);
    await this.enforceRateLimit(input.userId, input.organizationId, "challenge", CHALLENGE_LIMIT_PER_MINUTE);

    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + CHALLENGE_TTL_MS);
    const nonce = randomBytes(32).toString("base64url");
    const message = [
      "AION X WALLET LINK PROOF",
      `Domain: ${domain}`,
      `User: ${input.userId}`,
      `Organization: ${input.organizationId}`,
      `Network: ${NETWORK}`,
      `Address: ${input.address}`,
      `Nonce: ${nonce}`,
      `Issued At: ${issuedAt.toISOString()}`,
      `Expiration Time: ${expiresAt.toISOString()}`,
      "Purpose: Prove control of this wallet address. This is not a payment authorization.",
    ].join("\n");
    const messageHash = sha256(message);

    const challenge = await this.withSerializableRetry(async (tx) => {
      const created = await tx.walletLinkChallenge.create({
        data: {
          organizationId: input.organizationId,
          createdByUserId: input.userId,
          label,
          network: NETWORK,
          address: input.address,
          domain,
          message,
          messageHash,
          expiresAt,
        },
        select: { id: true, expiresAt: true, network: true, address: true, label: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId,
        actorUserId: input.userId,
        action: "WALLET_LINK_CHALLENGE_CREATED",
        resourceType: "WALLET_LINK_CHALLENGE",
        resourceId: created.id,
        metadata: { network: NETWORK, address: input.address, domain, expiresAt: expiresAt.toISOString() },
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
      return created;
    });

    return {
      challengeId: challenge.id,
      message,
      network: challenge.network,
      address: challenge.address,
      publicAddress: challenge.address,
      label: challenge.label,
      expiresAt: challenge.expiresAt.toISOString(),
    };
  }

  async verifyChallenge(input: {
    userId: string;
    organizationId: string;
    message: string;
    signature: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (typeof input.message !== "string" || input.message.length === 0 || input.message.length > MAX_MESSAGE_LENGTH ||
        typeof input.signature !== "string" || input.signature.length === 0 || input.signature.length > MAX_SIGNATURE_LENGTH) {
      throw new BadRequestException("A bounded wallet challenge message and SEP-53 signature are required.");
    }
    await this.enforceRateLimit(input.userId, input.organizationId, "verify", VERIFY_LIMIT_PER_MINUTE);
    const messageHash = sha256(input.message);
    const challenge = await this.prisma.walletLinkChallenge.findUnique({
      where: { messageHash },
      select: {
        id: true, organizationId: true, createdByUserId: true, label: true, network: true,
        address: true, domain: true, message: true, messageHash: true, expiresAt: true, consumedAt: true,
      },
    });
    if (!challenge || challenge.organizationId !== input.organizationId || challenge.createdByUserId !== input.userId ||
        challenge.network !== NETWORK || challenge.message !== input.message || challenge.messageHash !== messageHash ||
        challenge.domain !== getWalletLinkDomain(process.env.WALLET_LINK_DOMAIN, process.env.NODE_ENV, process.env.CORS_ORIGINS) ||
        challenge.consumedAt || challenge.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("Wallet challenge is invalid, expired, already used or belongs to another account.");
    }

    let signature: Buffer;
    try {
      const publicKeyBytes = Buffer.from(StrKey.decodeEd25519PublicKey(challenge.address));
      signature = decodeSignature(input.signature);
      if (publicKeyBytes.length !== 32 || signature.length !== 64) throw new Error("Invalid signature length");
    } catch {
      throw new BadRequestException("Invalid Stellar address or signature encoding.");
    }
    let signatureValid = false;
    try { signatureValid = Keypair.fromPublicKey(challenge.address).verifyMessage(input.message, signature); }
    catch { signatureValid = false; }
    if (!signatureValid) throw new UnauthorizedException("SEP-53 wallet signature verification failed.");

    const now = new Date();
    try {
      return await this.withSerializableRetry(async (tx) => {
        const consumed = await tx.walletLinkChallenge.updateMany({
          where: {
            id: challenge.id,
            organizationId: input.organizationId,
            createdByUserId: input.userId,
            messageHash,
            consumedAt: null,
            expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) throw new UnauthorizedException("Wallet challenge was already consumed or expired.");

        const existing = await tx.connectedWallet.findUnique({
          where: { network_address: { network: NETWORK, address: challenge.address } },
        });
        let linked;
        if (existing) {
          if (existing.organizationId !== input.organizationId || existing.userId !== input.userId) {
            throw new ConflictException("This wallet address is already linked to another account or organization.");
          }
          if (existing.status === "VERIFIED") {
            linked = existing;
          } else {
            linked = await tx.connectedWallet.update({
              where: { id: existing.id },
              data: { status: "VERIFIED", verifiedAt: now, revokedAt: null, label: challenge.label },
            });
          }
        } else {
          linked = await tx.connectedWallet.create({
            data: {
              organizationId: input.organizationId,
              userId: input.userId,
              network: NETWORK,
              address: challenge.address,
              label: challenge.label,
              status: "VERIFIED",
              verifiedAt: now,
            },
          });
        }

        await this.audit.recordInTransaction(tx, {
          organizationId: input.organizationId,
          actorUserId: input.userId,
          action: "WALLET_LINK_VERIFIED",
          resourceType: "CONNECTED_WALLET",
          resourceId: linked.id,
          metadata: { network: NETWORK, address: challenge.address, label: challenge.label },
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        });
        return {
          id: linked.id, network: linked.network, address: linked.address, publicAddress: linked.address, label: linked.label,
          status: linked.status, verifiedAt: linked.verifiedAt.toISOString(),
        };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if ((error as { code?: string }).code === "P2002") {
        throw new ConflictException("This wallet address was linked concurrently; refresh the wallet list.");
      }
      throw error;
    }
  }

  async list(userId: string, organizationId: string) {
    return this.prisma.connectedWallet.findMany({
      where: { userId, organizationId, status: "VERIFIED" },
      select: { id: true, network: true, address: true, label: true, status: true, verifiedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async revoke(userId: string, organizationId: string, id: string) {
    return this.withSerializableRetry(async (tx) => {
      const result = await tx.connectedWallet.updateMany({
        where: { id, userId, organizationId, status: "VERIFIED" },
        data: { status: "REVOKED", revokedAt: new Date() },
      });
      if (result.count !== 1) throw new NotFoundException("Verified wallet link not found.");
      await this.audit.recordInTransaction(tx, {
        organizationId,
        actorUserId: userId,
        action: "WALLET_LINK_REVOKED",
        resourceType: "CONNECTED_WALLET",
        resourceId: id,
      });
      return { revoked: true };
    });
  }
}
