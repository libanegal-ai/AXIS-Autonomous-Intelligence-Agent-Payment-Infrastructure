import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

const SCRYPT_N = 1 << 15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 32;
const MAXMEM = 64 * 1024 * 1024;

type ScryptOptions = {
  N: number;
  r: number;
  p: number;
  maxmem: number;
};

function deriveScrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derived) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derived);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 1024) {
    throw new Error("Password must contain between 12 and 1024 characters.");
  }

  const salt = randomBytes(16);
  const derived = await deriveScrypt(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAXMEM,
  });

  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    derived.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  if (password.length === 0 || password.length > 1024) return false;

  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (
    !Number.isSafeInteger(n) ||
    n !== SCRYPT_N ||
    r !== SCRYPT_R ||
    p !== SCRYPT_P ||
    !parts[4] ||
    !parts[5]
  ) {
    return false;
  }

  try {
    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    if (salt.length !== 16 || expected.length !== KEY_LENGTH) return false;

    const actual = await deriveScrypt(password, salt, KEY_LENGTH, {
      N: n,
      r,
      p,
      maxmem: MAXMEM,
    });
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
  const compact = value.toUpperCase().replace(/\s/gu, "");
  if (!compact || !/^[A-Z2-7]+={0,6}$/u.test(compact)) return null;

  const normalized = compact.replace(/=+$/u, "");
  const remainder = normalized.length % 8;
  if (![0, 2, 4, 5, 7].includes(remainder)) return null;

  const padding = compact.length - normalized.length;
  const expectedPadding = remainder === 0 ? 0 : 8 - remainder;
  if (padding > 0 && (padding !== expectedPadding || compact.length % 8 !== 0)) return null;

  let accumulator = 0;
  let bitCount = 0;
  const output: number[] = [];
  for (const character of normalized) {
    const index = alphabet.indexOf(character);
    if (index < 0) return null;
    accumulator = (accumulator << 5) | index;
    bitCount += 5;
    if (bitCount >= 8) {
      bitCount -= 8;
      output.push((accumulator >> bitCount) & 0xff);
      accumulator &= (1 << bitCount) - 1;
    }
  }

  // RFC 4648 requires unused trailing bits to be zero.
  if (bitCount > 0 && accumulator !== 0) return null;
  return Buffer.from(output);
}

function hotp(secret: Buffer, counter: bigint): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", secret).update(message).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary =
    ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

/** Verify six-digit RFC 6238 TOTP with a 30-second step and ±1 step drift. */
export function verifyTotp(base32Secret: string, candidate: string, nowMs = Date.now()): boolean {
  if (!/^\d{6}$/u.test(candidate) || !Number.isSafeInteger(nowMs) || nowMs < 0) return false;

  const secret = decodeBase32(base32Secret);
  if (!secret || secret.length < 10) return false;

  const counter = BigInt(Math.floor(nowMs / 30_000));
  for (const drift of [-1n, 0n, 1n]) {
    const candidateCounter = counter + drift;
    if (candidateCounter < 0n) continue;
    const expected = Buffer.from(hotp(secret, candidateCounter));
    const supplied = Buffer.from(candidate);
    if (timingSafeEqual(expected, supplied)) return true;
  }
  return false;
}

function mfaEncryptionKey(): Buffer {
  const encoded = process.env.MFA_ENCRYPTION_KEY;
  if (!encoded) throw new Error("MFA_ENCRYPTION_KEY is required for MFA operations.");
  if (!/^[A-Za-z0-9+/]{43}=$/u.test(encoded)) {
    throw new Error("MFA_ENCRYPTION_KEY must be a canonical base64-encoded 32-byte key.");
  }

  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) {
    throw new Error("MFA_ENCRYPTION_KEY must be a canonical base64-encoded 32-byte key.");
  }
  return key;
}

function decodeBase64Url(value: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) return null;
  const decoded = Buffer.from(value, "base64url");
  return decoded.toString("base64url") === value ? decoded : null;
}

export function generateTotpSecret(): string {
  const bytes = randomBytes(20);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");

  let output = "";
  for (let index = 0; index < bits.length; index += 5) {
    output += alphabet[Number.parseInt(bits.slice(index, index + 5).padEnd(5, "0"), 2)];
  }
  return output;
}

export function encryptMfaSecret(secret: string): string {
  if (secret.length === 0 || secret.length > 1024) {
    throw new Error("MFA secret must contain between 1 and 1024 characters.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", mfaEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [iv, tag, encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptMfaSecret(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error("Invalid encrypted MFA secret.");
  }

  const [ivText, tagText, encryptedText] = parts as [string, string, string];
  const iv = decodeBase64Url(ivText);
  const tag = decodeBase64Url(tagText);
  const encrypted = decodeBase64Url(encryptedText);
  if (!iv || !tag || !encrypted || iv.length !== 12 || tag.length !== 16 || encrypted.length === 0) {
    throw new Error("Invalid encrypted MFA secret.");
  }

  const decipher = createDecipheriv("aes-256-gcm", mfaEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export function generateRecoveryCodes(count = 10): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 20) {
    throw new Error("Invalid recovery-code count.");
  }
  return Array.from({ length: count }, () => randomBytes(16).toString("hex").toUpperCase());
}
