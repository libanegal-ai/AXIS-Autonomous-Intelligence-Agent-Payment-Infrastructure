import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function canonicalDomain(origin?: string): string {
  const configured = process.env.WALLET_LINK_DOMAIN?.trim();
  if (!configured) {
    if (process.env.NODE_ENV === "production") throw new UnauthorizedException("WALLET_LINK_DOMAIN must be configured in production.");
    if (!origin) return "localhost";
    const local = new URL(origin);
    if (local.hostname !== "localhost" && local.hostname !== "127.0.0.1") throw new UnauthorizedException("Wallet-link origin is not allowed.");
    return local.host;
  }
  const expected = configured.includes("://") ? new URL(configured).host : configured.replace(/^https?:\/\//u, "").replace(/\/$/u, "");
  if (!origin) throw new UnauthorizedException("A valid browser origin is required.");
  const actual = new URL(origin);
  if (actual.protocol !== "https:" && actual.hostname !== "localhost" && actual.hostname !== "127.0.0.1") {
    throw new UnauthorizedException("Wallet-link origin must use HTTPS.");
  }
  if (actual.host.toLowerCase() !== expected.toLowerCase()) throw new UnauthorizedException("Wallet-link origin is not the configured canonical domain.");
  return expected;
}

@Injectable()
export class WalletLinksService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async createChallenge(input: { organizationId: string; userId: string; address: string; label: string; network: string; origin?: string }) {
    if (input.network !== "stellar-testnet" || !StrKey.isValidEd25519PublicKey(input.address)) {
      throw new ConflictException("Only valid Stellar Testnet public addresses can be linked.");
    }
    const label = input.label.trim();
    if (!label || label.length > 80) throw new ConflictException("Wallet label must contain 1-80 characters.");
    const domain = canonicalDomain(input.origin);
    const nonce = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
    const message = [
      "AION X Stellar wallet ownership verification",
      "Domain: " + domain,
      "Organization: " + input.organizationId,
      "Address: " + input.address,
      "Network: stellar-testnet",
      "Nonce: " + nonce,
      "Expires: " + expiresAt.toISOString(),
      "Purpose: Link this public wallet to the organization. This message does not authorize a payment.",
    ].join("\n");
    const challenge = await this.prisma.walletLinkChallenge.create({
      data: {
        organizationId: input.organizationId,
        createdByUserId: input.userId,
        label,
        network: "stellar-testnet",
        address: input.address,
        domain,
        message,
        messageHash: sha256(message),
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
    return { challengeId: challenge.id, message, expiresAt: challenge.expiresAt.toISOString(), network: "stellar-testnet", address: input.address };
  }

  async verifyChallenge(input: { organizationId: string; userId: string; message: string; signature: string; origin?: string; ipAddress?: string; userAgent?: string }) {
    if (typeof input.message !== "string" || input.message.length > 2048 ||
        typeof input.signature !== "string" || input.signature.length > 256) {
      throw new UnauthorizedException("Invalid wallet ownership proof.");
    }
    const challenge = await this.prisma.walletLinkChallenge.findFirst({
      where: {
        organizationId: input.organizationId,
        createdByUserId: input.userId,
        messageHash: sha256(input.message),
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!challenge || challenge.message !== input.message) throw new UnauthorizedException("Wallet-link challenge is invalid, expired or already used.");\n    if (canonicalDomain(input.origin) !== challenge.domain) throw new UnauthorizedException("Wallet-link verification origin does not match the challenge domain.");
    let signature: Buffer;
    try {
      signature = Buffer.from(input.signature, "base64");
      if (signature.length !== 64 || signature.toString("base64").replace(/=+$/u, "") !== input.signature.replace(/=+$/u, "")) {
        throw new Error("Invalid signature encoding.");
      }
      const keypair = Keypair.fromPublicKey(challenge.address);
      if (!keypair.verifyMessage(challenge.message, signature)) {
        throw new Error("Signature verification failed.");
      }
    } catch {
      throw new UnauthorizedException("Stellar wallet signature is invalid.");
    }

    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const consumed = await tx.walletLinkChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, expiresAt: { gt: new Date() } },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) throw new UnauthorizedException("Wallet-link challenge has already been consumed.");
      const existing = await tx.connectedWallet.findFirst({
        where: { organizationId: input.organizationId, network: challenge.network, address: challenge.address },
      });
      const wallet = existing
        ? await tx.connectedWallet.update({
            where: { id: existing.id },
            data: { userId: input.userId, label: challenge.label, status: "ACTIVE", verifiedAt: new Date(), revokedAt: null },
          })
        : await tx.connectedWallet.create({
            data: {
              organizationId: input.organizationId, userId: input.userId, network: challenge.network,
              address: challenge.address, label: challenge.label, status: "ACTIVE", verifiedAt: new Date(),
            },
          });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId,
        actorUserId: input.userId,
        action: "STELLAR_WALLET_LINKED",
        resourceType: "CONNECTED_WALLET",
        resourceId: wallet.id,
        metadata: { network: challenge.network, address: challenge.address, verification: "SEP-53" },
        ipAddress: input.ipAddress?.slice(0, 64),
        userAgent: input.userAgent?.slice(0, 512),
      });
      return { id: wallet.id, address: wallet.address, status: "VERIFIED" as const, network: wallet.network, label: wallet.label };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
