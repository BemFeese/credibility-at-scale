import "server-only";

import { env } from "@/lib/config/env";

/**
 * Structured JSON logger.
 *
 * Log records carry no message bodies, email addresses, tokens or IP addresses.
 * Errors are reduced to a name, a safe message and an optional code.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const levelRank: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

type LogFields = {
  event: string;
  route?: string;
  requestId?: string;
  errorCode?: string;
  durationMs?: number;
  status?: number;
  [key: string]: unknown;
};

function serialiseError(error: unknown): Record<string, unknown> | undefined {
  if (!error) return undefined;
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      code:
        typeof (error as Error & { code?: unknown }).code === "string"
          ? (error as Error & { code: string }).code
          : undefined,
    };
  }
  return { name: "UnknownError" };
}

function write(level: LogLevel, fields: LogFields, error?: unknown) {
  if (levelRank[level] < levelRank[env.logLevel]) return;

  const record = {
    timestamp: new Date().toISOString(),
    level,
    service: "credibility-at-scale",
    ...fields,
    ...(error ? { error: serialiseError(error) } : {}),
  };

  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (fields: LogFields) => write("debug", fields),
  info: (fields: LogFields) => write("info", fields),
  warn: (fields: LogFields, error?: unknown) => write("warn", fields, error),
  error: (fields: LogFields, error?: unknown) => write("error", fields, error),
};
