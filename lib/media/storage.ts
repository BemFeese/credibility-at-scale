import "server-only";

import path from "node:path";

import { env } from "@/lib/config/env";

/**
 * Media path resolution.
 *
 * `MEDIA_DIR` is the single source of truth for where uploads live. The
 * database stores a path relative to that root, so the same database works in
 * development (`./storage/media`) and in the container (`/storage/media`).
 *
 * Rows created before the deployment stage stored the legacy prefix
 * `storage/media/...`. Those rows remain readable: the prefix is stripped
 * before the path is joined to `MEDIA_DIR`.
 */

const LEGACY_PREFIX = "storage/media/";

/** Build the value written to `media_assets.stored_path`. */
export function storedMediaPath(folder: string, filename: string): string {
  return path.posix.join(folder, filename);
}

/**
 * Resolve a stored path to an absolute file inside `MEDIA_DIR`.
 *
 * Returns `null` when the value escapes the media root, is empty, or resolves
 * to the root itself. Callers must treat `null` as not found.
 */
export function resolveStoredMediaPath(storedPath: string): string | null {
  const normalised = storedPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const relative = normalised.startsWith(LEGACY_PREFIX)
    ? normalised.slice(LEGACY_PREFIX.length)
    : normalised;

  if (!relative || relative.split("/").includes("..")) return null;

  const absolute = path.resolve(env.mediaDir, relative);
  const relativeToRoot = path.relative(env.mediaDir, absolute);

  if (
    relativeToRoot === "" ||
    relativeToRoot.startsWith("..") ||
    path.isAbsolute(relativeToRoot)
  ) {
    return null;
  }

  return absolute;
}
