import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const NETWORK = "stellar-testnet";
const DOMAIN = "aionx.app";

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

@Injectable()
export class WalletLinksService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async createChallenge(input: {
    userId: string; organizationId: string; publicAddress: string; network: string;
    ipAddress?: string; userAgent?: string;
  }) {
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
      `Domain: ${DOMAIN}`,
      `User: ${input.userId}`,
      `Organization: ${input.organizationId}`,
      `Network: ${NETWORK}`,
      `Address: ${input.publicAddress}`,
      `Nonce: ${nonce}`,
      `Issued At: ${issuedAt.toISOString()}`,
      `Expiration Time: ${expiresAt.toISOString()}`,
      "Purpose: Prove control of this wallet address. This is not a payment authorization."
    ].join("\n");

    await this.prisma.walletLinkChallenge.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        network: NETWORK,
        publicAddress: input.publicAddress,
        challengeHash: sha256(message),
        expiresAt,
      },
    });
    await this.audit.record({
      organizationId: input.organizationId, actorUserId: input.userId,
      action: "WALLET_LINK_CHALLENGE_CREATED", resourceType: "WALLET_LINK_CHALLENGE",
      metadata: { network: NETWORK, publicAddress: input.publicAddress, expiresAt: expiresAt.toISOString() },
      ipAddress: input.ipAddress, userAgent: input.userAgent,
    });
    return { message, network: NETWORK, publicAddress: input.publicAddress, expiresAt: expiresAt.toISOString() };
  }

  async verifyChallenge(input: {
    userId: string; organizationId: string; message: string; signature: string;
    ipAddress?: string; userAgent?: string;
  }) {
    if (input.message.length > 2048 || input.signature.length > 256) throw new BadRequestException("Invalid wallet proof payload.");
    const lines = input.message.split("\n");
    const field = (prefix: string) => lines.find((line) => line.startsWith(prefix))?.slice(prefix.length);
    const publicAddress = field("Address: ");
    const network = field("Network: ");
    if (lines[0] !== "AION X WALLET LINK PROOF" || field("Domain: ") !== DOMAIN ||
        field("User: ") !== input.userId || field("Organization: ") !== input.organizationId ||
        network !== NETWORK || !publicAddress || !field("Nonce: ") ||
        !field("Issued At: ") || !field("Expiration Time: ") ||
        !lines.includes("Purpose: Prove control of this wallet address. This is not a payment authorization.")) {
      throw new UnauthorizedException("Wallet proof does not match this account.");
    }

    let key: Buffer;
    let signature: Buffer;
    try {
      key = Buffer.from(StrKey.decodeEd25519PublicKey(publicAddress));
      signature = Buffer.from(input.signature, "base64");
    } catch { throw new BadRequestException("Invalid Stellar address or signature encoding."); }
    if (key.length !== 32 || signature.length !== 64 || signature.toString("base64") !== input.signature) {
      throw new BadRequestException("Invalid Stellar signature.");
    }
    // Varial signMessage follows SEP-53: prefix + SHA-256 + Ed25519.
    // Accept the documented wallet hex representation and the API's base64 transport form.
    let signatureBytes: Buffer;
    if (/^[0-9a-f]{128}$/iu.test(input.signature)) {
      signatureBytes = Buffer.from(input.signature, "hex");
    } else {
      signatureBytes = signature;
    }
    const publicKeypair = Keypair.fromPublicKey(publicAddress);
    if (!publicKeypair.verifyMessage(input.message, signatureBytes)) {
      throw new UnauthorizedException("Wallet SEP-53 message signature verification failed.");
    }

    const challengeHash = sha256(input.message);
    const now = new Date();
    try {
      const linked = await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.walletLinkChallenge.updateMany({
          where: {
            challengeHash, userId: input.userId, organizationId: input.organizationId,
            network: NETWORK, publicAddress, consumedAt: null, expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) throw new UnauthorizedException("Challenge expired, already used, or not found.");
        return tx.connectedWallet.create({
          data: {
            organizationId: input.organizationId, userId: input.userId,
            network: NETWORK, publicAddress, status: "VERIFIED", verifiedAt: now,
          },
          select: { id: true, network: true, publicAddress: true, status: true, verifiedAt: true },
        });
      }, { isolationLevel: "Serializable" });
      await this.audit.record({
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "WALLET_LINK_VERIFIED", resourceType: "CONNECTED_WALLET", resourceId: linked.id,
        metadata: { network: NETWORK, publicAddress },
        ipAddress: input.ipAddress, userAgent: input.userAgent,
      });
      return linked;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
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
    const result = await this.prisma.connectedWallet.updateMany({
      where: { id, userId, organizationId, status: "VERIFIED" },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    if (result.count !== 1) throw new UnauthorizedException("Verified wallet link not found.");
    await this.audit.record({
      organizationId, actorUserId: userId, action: "WALLET_LINK_REVOKED",
      resourceType: "CONNECTED_WALLET", resourceId: id,
    });
    return { revoked: true };
  }
}
