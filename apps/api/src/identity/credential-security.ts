import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const SCRYPT_N = 1 << 15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 32;
const MAXMEM = 64 * 1024 * 1024;

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 1024) {
    throw new Error("Password must contain between 12 and 1024 characters.");
  }
  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, KEY_LENGTH, {
    N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: MAXMEM,
  })) as Buffer;
  return ["scrypt", SCRYPT_N, SCRYPT_R, SCRYPT_P,
    salt.toString("base64url"), derived.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!Number.isSafeInteger(n) || n !== SCRYPT_N || r !== SCRYPT_R || p !== SCRYPT_P ||
      !parts[4] || !parts[5]) return false;
  try {
    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    if (salt.length !== 16 || expected.length !== KEY_LENGTH) return false;
    const actual = (await scrypt(password, salt, KEY_LENGTH, {
      N: n, r, p, maxmem: MAXMEM,
    })) as Buffer;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function createOpaqueSecret(bytes = 32): string {
  if (!Number.isInteger(bytes) || bytes < 32 || bytes > 128) {
    throw new Error("Secret size must be between 32 and 128 bytes.");
  }
  return randomBytes(bytes).toString("base64url");
}

export function hashOpaqueSecret(secret: string): string {
  return createHash("sha256").update(secret, "utf8").digest("hex");
}

function decodeBase32(value: string): Buffer | null {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const normalized = value.toUpperCase().replace(/=+$/u, "").replace(/\s/gu, "");
  let bits = "";
  for (const character of normalized) {
    const index = alphabet.indexOf(character);
    if (index < 0) return null;
    bits += index.toString(2).padStart(5, "0");
  }
  const output: number[] = [];
  for (let offset = 0; offset + 8 <= bits.length; offset += 8) {
    output.push(Number.parseInt(bits.slice(offset, offset + 8), 2));
  }
  return Buffer.from(output);
}

function hotp(secret: Buffer, counter: bigint): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", secret).update(message).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary = ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

/** Verify six-digit RFC 6238 TOTP with a 30-second step and ±1 step drift. */
export function verifyTotp(base32Secret: string, candidate: string, nowMs = Date.now()): boolean {
  if (!/^\d{6}$/u.test(candidate) || !Number.isFinite(nowMs)) return false;
  const secret = decodeBase32(base32Secret);
  if (!secret || secret.length < 10) return false;
  const counter = BigInt(Math.floor(nowMs / 30_000));
  for (const drift of [-1n, 0n, 1n]) {
    const expected = Buffer.from(hotp(secret, counter + drift));
    const supplied = Buffer.from(candidate);
    if (timingSafeEqual(expected, supplied)) return true;
  }
  return false;
}
