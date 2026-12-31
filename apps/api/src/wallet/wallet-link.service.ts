import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Keypair } from "@stellar/stellar-sdk";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { resolveWalletLinkOrigin } from "./wallet-link-domain";

const NETWORK = "stellar-testnet";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function validBase64Signature(value: string): Buffer | null {
  if (!/^[A-Za-z0-9+/]{86}==$/u.test(value)) return null;
  const decoded = Buffer.from(value, "base64");
  return decoded.length === 64 && decoded.toString("base64") === value ? decoded : null;
}

@Injectable()
export class WalletLinkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rateLimiter: AuthRateLimiter,
  ) {}

  async listWallets(organizationId: string) {
    return this.prisma.wallet.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, label: true, walletType: true, custodyMode: true,
        network: true, address: true, status: true, createdAt: true,
      },
    });
  }

  async createChallenge(
    organizationId: string,
    actorUserId: string,
    input: { address: string; label: string; network: string },
  ) {
    this.rateLimiter.consume("wallet-link-create:" + organizationId + ":" + actorUserId, 5, 60_000);
    if (input.network !== NETWORK) throw new ConflictException("Only Stellar Testnet wallet linking is currently supported.");
    const address = input.address.trim();
    const label = input.label.trim();
    if (!label || label.length > 80) throw new ConflictException("Wallet label must contain 1-80 characters.");
    try {
      if (Keypair.fromPublicKey(address).publicKey() !== address) {
        throw new ConflictException("A canonical Stellar G-address is required.");
      }
    } catch {
      throw new ConflictException("A valid Stellar G-address is required.");
    }

    const alreadyLinked = await this.prisma.wallet.findFirst({
      where: { network: NETWORK, address },
      select: { id: true },
    });
    if (alreadyLinked) throw new ConflictException("This Stellar address is already linked to an AION X workspace.");

    const domain = resolveWalletLinkOrigin();
    const id = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CHALLENGE_TTL_MS);
    const nonce = randomBytes(32).toString("base64url");
    const message = [
      "AION X — Verify Stellar Wallet Ownership",
      "This message proves control of a Stellar public key. It does not authorize a payment or transaction.",
      "",
      "Domain: " + domain,
      "Organization: " + organizationId,
      "Challenge: " + id,
      "Wallet: " + address,
      "Network: " + NETWORK,
      "Nonce: " + nonce,
      "Issued At: " + now.toISOString(),
      "Expires At: " + expiresAt.toISOString(),
      "Action: Link this wallet to the AION X organization shown above.",
    ].join("\n");

    const challenge = await this.prisma.$transaction(async (tx) => {
      const created = await tx.walletLinkChallenge.create({
        data: {
          id, organizationId, createdByUserId: actorUserId, label,
          network: NETWORK, address, domain, message, messageHash: sha256(message), expiresAt,
        },
        select: { id: true, network: true, address: true, domain: true, message: true, expiresAt: true },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId,
        actorUserId,
        action: "WALLET_LINK_CHALLENGE_ISSUED",
        resourceType: "WALLET_LINK_CHALLENGE",
        resourceId: id,
        metadata: { network: NETWORK, address, domain, expiresAt: expiresAt.toISOString() },
      });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    return { ...challenge, signingStandard: "SEP-53", signatureEncoding: "base64-ed25519-64-byte", expiresInSeconds: 300 };
  }

  async verifyChallenge(
    organizationId: string,
    actorUserId: string,
    challengeId: string,
    signatureBase64: string,
  ) {
    this.rateLimiter.consume("wallet-link-verify:" + organizationId + ":" + actorUserId, 10, 60_000);
    if (!UUID_PATTERN.test(challengeId)) throw new NotFoundException("Wallet-link challenge not found.");
    const challenge = await this.prisma.walletLinkChallenge.findFirst({
      where: { id: challengeId, organizationId, createdByUserId: actorUserId },
    });
    if (!challenge) throw new NotFoundException("Wallet-link challenge not found.");
    const now = new Date();
    if (challenge.consumedAt) throw new ConflictException("Wallet-link challenge has already been used.");
    if (challenge.expiresAt <= now) throw new ConflictException("Wallet-link challenge has expired.");

    const storedHash = Buffer.from(challenge.messageHash, "hex");
    const computedHash = Buffer.from(sha256(challenge.message), "hex");
    if (storedHash.length !== 32 || !timingSafeEqual(storedHash, computedHash)) {
      throw new UnauthorizedException("Wallet-link challenge integrity verification failed.");
    }

    const signature = validBase64Signature(signatureBase64);
    if (!signature) throw new UnauthorizedException("A canonical 64-byte base64 SEP-53 signature is required.");
    let verified = false;
    try {
      verified = Keypair.fromPublicKey(challenge.address).verifyMessage(challenge.message, signature);
    } catch {
      verified = false;
    }
    if (!verified) throw new UnauthorizedException("The SEP-53 signature does not prove control of the requested Stellar address.");

    try {
      return await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.walletLinkChallenge.updateMany({
          where: {
            id: challenge.id,
            organizationId,
            createdByUserId: actorUserId,
            consumedAt: null,
            expiresAt: { gt: now },
            messageHash: challenge.messageHash,
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) {
          throw new ConflictException("Wallet-link challenge is expired, consumed or no longer valid.");
        }
        const wallet = await tx.wallet.create({
          data: {
            organizationId,
            label: challenge.label,
            walletType: "EXTERNAL",
            custodyMode: "NON_CUSTODIAL",
            network: challenge.network,
            address: challenge.address,
            status: "ACTIVE",
          },
          select: {
            id: true, label: true, walletType: true, custodyMode: true,
            network: true, address: true, status: true, createdAt: true,
          },
        });
        await this.audit.recordInTransaction(tx, {
          organizationId,
          actorUserId,
          action: "WALLET_OWNERSHIP_VERIFIED_AND_LINKED",
          resourceType: "WALLET",
          resourceId: wallet.id,
          metadata: {
            challengeId: challenge.id,
            network: wallet.network,
            address: wallet.address,
            domain: challenge.domain,
            signingStandard: "SEP-53",
            custodyMode: "NON_CUSTODIAL",
          },
        });
        return { wallet, ownershipVerified: true, signingStandard: "SEP-53" };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      const code = (error as { code?: string }).code;
      if (code === "P2002" || code === "P2034") {
        throw new ConflictException("Wallet is already linked or this challenge was consumed by another request.");
      }
      throw error;
    }
  }
}
