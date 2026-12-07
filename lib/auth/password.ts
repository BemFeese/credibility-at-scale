import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * Password hashing and policy.
 *
 * scrypt (N=2^15, r=8, p=1) with a 32-byte random salt and a 64-byte derived
 * key. The stored format is `scrypt$N$r$p$salt$hash` using base64url, which is
 * self-describing so parameters can be raised later without a schema change.
 *
 * This module is deliberately framework-free (no `server-only`) so the admin
 * creation CLI can use it outside the React runtime.
 */

const N = 32768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 32;
const MAX_MEMORY = 128 * N * R * 2; // headroom above the exact scrypt footprint

const COMMON_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "123456789012",
  "qwertyuiop12",
  "letmein12345",
  "adminadmin12",
  "welcome12345",
  "changeme1234",
  "credibility1",
]);

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LENGTH);
  const derived = scryptSync(password, salt, KEY_LENGTH, {
    N,
    r: R,
    p: P,
    maxmem: MAX_MEMORY,
  });
  return [
    "scrypt",
    String(N),
    String(R),
    String(P),
    salt.toString("base64url"),
    derived.toString("base64url"),
  ].join("$");
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }

  const saltPart = parts[4];
  const hashPart = parts[5];
  if (!saltPart || !hashPart) return false;

  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(saltPart, "base64url");
    expected = Buffer.from(hashPart, "base64url");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;

  let actual: Buffer;
  try {
    actual = scryptSync(password, salt, expected.length, {
      N: n,
      r,
      p,
      maxmem: MAX_MEMORY,
    });
  } catch {
    return false;
  }

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Returns a user-facing message, or null when the password is acceptable. */
export function validatePasswordPolicy(password: string): string | null {
  if (password.length < 12) {
    return "Use at least 12 characters.";
  }
  if (password.length > 128) {
    return "Use no more than 128 characters.";
  }
  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  if (classes < 3) {
    return "Use at least three of: lowercase, uppercase, number, symbol.";
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return "That password is too common. Choose another.";
  }
  return null;
}
