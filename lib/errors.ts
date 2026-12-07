import { randomUUID } from "node:crypto";

/**
 * Application error with a public-safe message and a reference ID.
 *
 * The reference is shown to the visitor and written to the server log, so a
 * support request can be matched to one record without exposing internals.
 */

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly referenceId: string;

  constructor(
    message: string,
    options: { code?: string; status?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code ?? "APP_ERROR";
    this.status = options.status ?? 500;
    this.referenceId = randomUUID();
  }
}

export function newReferenceId(): string {
  return randomUUID();
}

export const PUBLIC_ERROR_MESSAGE =
  "Something went wrong while loading this page. Please try again.";
