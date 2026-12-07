import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/config/env";
import { logger } from "@/lib/logger";

/**
 * SMTP delivery.
 *
 * Configuration lives in the environment, never in the database, so an editor
 * cannot change the mail server through the CMS. When SMTP is not configured the
 * caller must keep the honest "stored but not emailed" state; nothing here
 * pretends a message was delivered.
 */

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

export type MailResult =
  | { ok: true; messageId: string }
  | { ok: false; error: string };

let cached: Transporter | null = null;

export function mailConfigured(): boolean {
  return Boolean(env.smtp.host && env.smtp.from);
}

function transport(): Transporter {
  if (cached) return cached;
  cached = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth:
      env.smtp.user && env.smtp.pass
        ? { user: env.smtp.user, pass: env.smtp.pass }
        : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return cached;
}

export async function sendMail(message: MailMessage): Promise<MailResult> {
  if (!mailConfigured()) {
    return { ok: false, error: "SMTP is not configured." };
  }

  try {
    const info = await transport().sendMail({
      from: env.smtp.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      replyTo: message.replyTo,
      headers: message.headers,
    });
    logger.info({ event: "email.sent", messageId: info.messageId ?? null });
    return { ok: true, messageId: String(info.messageId ?? "") };
  } catch (error) {
    logger.error({ event: "email.send.failed" }, error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message.slice(0, 300)
          : "Unknown delivery error",
    };
  }
}
