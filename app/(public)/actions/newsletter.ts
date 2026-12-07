"use server";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { siteSettings, subscribers } from "@/lib/db/schema";
import { env } from "@/lib/config/env";
import { hashToken, randomToken } from "@/lib/auth/tokens";
import { logger } from "@/lib/logger";
import { assertSameOrigin } from "@/lib/auth/guard";
import { mailConfigured, sendMail } from "@/lib/email/mailer";
import { newsletterConfirmation } from "@/lib/email/templates";
import { createEmailToken } from "@/lib/email/tokens";

/**
 * Newsletter sign-up.
 *
 * Double opt-in: the address is stored unconfirmed with a hashed confirmation
 * token, then a confirmation email is sent. The subscription becomes active only
 * when the recipient follows that link. The response never reveals whether an
 * address was already on the list.
 *
 * Sign-up is refused when the CMS setting is off or SMTP is not configured, so
 * the site never collects an address it cannot confirm.
 */

export type NewsletterState = { ok?: boolean; message?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pepper(): string {
  return `newsletter:${env.sessionSecret ?? "development"}`;
}

export async function subscribeToNewsletter(
  _previous: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, message: "Thank you." };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { ok: false, message: "Enter a valid email address." };
  }
  if (!formData.get("consent")) {
    return { ok: false, message: "Please confirm that you want to subscribe." };
  }

  try {
    await assertSameOrigin();

    const [settings] = await db
      .select({ enabled: siteSettings.newsletterEnabled })
      .from(siteSettings)
      .where(eq(siteSettings.id, 1))
      .limit(1);
    if (!settings || settings.enabled !== 1) {
      return {
        ok: false,
        message: "Newsletter sign-up is not available yet.",
      };
    }
    if (!mailConfigured()) {
      return {
        ok: false,
        message:
          "Newsletter sign-up is not available yet because email delivery is not configured.",
      };
    }

    const now = new Date().toISOString();
    const confirmToken = randomToken(32);
    const confirmTokenHash = hashToken(confirmToken, pepper());

    const [existing] = await db
      .select({ id: subscribers.id })
      .from(subscribers)
      .where(eq(subscribers.email, email))
      .limit(1);

    let subscriberId: number;
    if (existing) {
      subscriberId = existing.id;
      await db
        .update(subscribers)
        .set({
          consentAt: now,
          confirmedAt: null,
          unsubscribedAt: null,
          confirmTokenHash,
        })
        .where(eq(subscribers.id, existing.id));
    } else {
      const inserted = await db
        .insert(subscribers)
        .values({
          email,
          consentAt: now,
          confirmTokenHash,
          source: "website",
          createdAt: now,
        })
        .returning({ id: subscribers.id });
      subscriberId = inserted[0]?.id ?? 0;
    }

    const confirmUrl = `${env.siteUrl}/newsletter/confirm?token=${encodeURIComponent(confirmToken)}`;
    const unsubscribeUrl = `${env.siteUrl}/newsletter/unsubscribe?token=${encodeURIComponent(
      createEmailToken(subscriberId, "unsubscribe"),
    )}`;
    const message = newsletterConfirmation(email, confirmUrl, unsubscribeUrl);
    const delivery = await sendMail({
      to: email,
      subject: message.subject,
      text: message.text,
      html: message.html,
      headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
    });

    if (!delivery.ok) {
      await db
        .update(subscribers)
        .set({ confirmTokenHash: null })
        .where(eq(subscribers.id, subscriberId));
      return {
        ok: false,
        message:
          "The confirmation email could not be sent. Please try again later.",
      };
    }

    return {
      ok: true,
      message:
        "Thank you. Check your inbox and follow the link to confirm your subscription.",
    };
  } catch (error) {
    logger.error({ event: "newsletter.subscribe.failed" }, error);
    return { ok: false, message: "The subscription could not be saved." };
  }
}
