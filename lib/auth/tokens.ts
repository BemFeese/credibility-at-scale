import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * Opaque token helpers. Only hashes are stored; raw tokens exist solely in the
 * cookie or in a one-time link. Tokens are hashed with HMAC-SHA-256 keyed by a
 * server pepper so a stolen database cannot be used to forge sessions.
 *
 * Framework-free so CLI scripts and tests can reuse it.
 */

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function hashToken(token: string, pepper: string): string {
  return createHmac("sha256", pepper).update(token, "utf8").digest("hex");
}
