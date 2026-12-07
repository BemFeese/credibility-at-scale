import "server-only";

/** Small parsing helpers shared by admin server actions. */

export function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export function optional(formData: FormData, key: string): string | null {
  const value = text(formData, key);
  return value.length === 0 ? null : value;
}

export function integer(formData: FormData, key: string, fallback = 0): number {
  const value = Number.parseInt(text(formData, key), 10);
  return Number.isFinite(value) ? value : fallback;
}

export function checked(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "1" || value === "true";
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isHttpsUrl(value: string): boolean {
  if (!value.startsWith("https://")) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

export function toIsoDate(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** Build a redirect target carrying a one-line flash message. */
export function flash(
  path: string,
  ok?: string,
  error?: string,
  extra?: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  if (ok) params.set("ok", ok);
  if (error) params.set("error", error);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value !== undefined) params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export const STATUS_OPTIONS = [
  ["draft", "Draft"],
  ["awaiting_author", "Awaiting author"],
  ["approved", "Approved"],
  ["published", "Published"],
  ["archived", "Archived"],
] as const;
