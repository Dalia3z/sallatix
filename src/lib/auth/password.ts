/**
 * Password hashing (server-side only).
 *
 * Uses Node's built-in scrypt with a per-password random salt. Passwords are
 * never stored in plaintext. The stored format is self-describing so the cost
 * parameters can be raised later without invalidating existing hashes:
 *
 *   scrypt$N=16384,r=8,p=1$<salt-base64>$<derived-key-base64>
 */
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
  options?: { N?: number; r?: number; p?: number },
) => Promise<Buffer>;

const PREFIX = "scrypt";
const KEY_LENGTH = 32;
const SALT_BYTES = 16;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;

function encodeParams(): string {
  return `N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}`;
}

function parseParams(
  params: string | undefined,
): { N?: number; r?: number; p?: number } | undefined {
  if (!params) return undefined;
  const out: Record<string, number> = {};
  for (const part of params.split(",")) {
    const [k, v] = part.split("=");
    if (k && v) out[k] = Number(v);
  }
  return out.N || out.r || out.p
    ? { N: out.N, r: out.r, p: out.p }
    : undefined;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES).toString("base64");
  const derived = await scryptAsync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [PREFIX, encodeParams(), salt, derived.toString("base64")].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  try {
    const [prefix, params, saltB64, keyB64] = stored.split("$");
    if (prefix !== PREFIX || !saltB64 || !keyB64) return false;
    const options = parseParams(params);
    const expected = Buffer.from(keyB64, "base64");
    const actual = await scryptAsync(password, saltB64, expected.length, options);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/**
 * Return a list of human-readable issues, or an empty list if the password is
 * acceptable. Used by the bootstrap to refuse weak initial credentials.
 */
export function passwordIssues(password: string): string[] {
  const issues: string[] = [];
  if (password.length < 12) issues.push("at least 12 characters");
  if (!/[a-zA-Z]/.test(password)) issues.push("at least one letter");
  if (!/[0-9]/.test(password)) issues.push("at least one digit");
  return issues;
}
