"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { enquiries, siteSettings } from "@/lib/db/schema";
import { env } from "@/lib/config/env";
import { logger } from "@/lib/logger";
import { assertSameOrigin } from "@/lib/auth/guard";
import { getClientIp, hashIp } from "@/lib/auth/rate-limit";
import { mailConfigured, sendMail } from "@/lib/email/mailer";
import { enquiryNotification } from "@/lib/email/templates";

/**
 * Public enquiry submission.
 *
 * The message is stored first, then emailed to the configured enquiry inbox when
 * SMTP is available. The stored row records whether delivery succeeded, failed
 * or is still queued. The visitor is told only what actually happened; no
 * message claims an email was delivered when SMTP is absent.
 */

const ENQUIRY_CATEGORIES = [
  "general",
  "institutional-purchase",
  "bulk-order",
  "university-adoption",
  "seminar",
  "briefing",
  "presentation",
  "interview",
  "speaking",
  "press",
] as const;

export type EnquiryState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string> | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Small in-process throttle: five submissions per hashed IP per hour. It is a
// backstop, not a replacement for the reverse-proxy rate limit on the VPS.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function throttled(key: string): boolean {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(key, hits);
    return true;
  }
  hits.push(now);
  recent.set(key, hits);
  return false;
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function submitEnquiry(
  _previous: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  // Honeypot: a real browser leaves this hidden field empty.
  if (text(formData, "website")) {
    return { ok: true, message: "Thank you. Your enquiry has been received." };
  }

  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const organisation = text(formData, "organisation");
  const category = text(formData, "category") || "general";
  const subject = text(formData, "subject");
  const message = text(formData, "message");
  const consent = formData.get("consent");

  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 120) {
    errors.name = "Enter your name (2–120 characters).";
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.email = "Enter a valid email address.";
  }
  if (organisation.length > 160) {
    errors.organisation = "Use no more than 160 characters.";
  }
  if (!(ENQUIRY_CATEGORIES as readonly string[]).includes(category)) {
    errors.category = "Choose a valid enquiry type.";
  }
  if (subject.length < 3 || subject.length > 160) {
    errors.subject = "Enter a subject (3–160 characters).";
  }
  if (message.length < 20 || message.length > 4000) {
    errors.message = "Enter a message (20–4000 characters).";
  }
  if (!consent) {
    errors.consent = "Please confirm that the enquiry may be stored.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors,
    };
  }

  try {
    await assertSameOrigin();

    const headerList = await headers();
    const ipHash = hashIp(getClientIp(headerList));
    if (throttled(ipHash)) {
      return {
        ok: false,
        message: "Too many enquiries from this connection. Please try again later.",
        errors: null,
      };
    }

    const now = new Date().toISOString();
    const inserted = await db
      .insert(enquiries)
      .values({
        name,
        email,
        organisation: organisation || null,
        category,
        subject,
        message,
        consentAt: now,
        deliveryStatus: "queued",
        ipHash,
        userAgent: headerList.get("user-agent")?.slice(0, 400) ?? null,
        createdAt: now,
      })
      .returning({ id: enquiries.id });
    const enquiryId = inserted[0]?.id ?? 0;

    let delivered = false;
    if (enquiryId > 0 && mailConfigured()) {
      const [settings] = await db
        .select({ contactEmail: siteSettings.contactEmail })
        .from(siteSettings)
        .where(eq(siteSettings.id, 1))
        .limit(1);
      const recipient = env.enquiryTo ?? settings?.contactEmail;
      if (recipient) {
        const content = enquiryNotification({
          name,
          email,
          organisation: organisation || null,
          category,
          subject,
          message,
        });
        const result = await sendMail({
          to: recipient,
          replyTo: email,
          subject: content.subject,
          text: content.text,
          html: content.html,
        });
        delivered = result.ok;
        await db
          .update(enquiries)
          .set({
            deliveryStatus: result.ok ? "sent" : "failed",
            deliveryError: result.ok ? null : result.error,
          })
          .where(eq(enquiries.id, enquiryId));
      }
    }

    return {
      ok: true,
      message: delivered
        ? "Thank you. Your enquiry has been received and emailed to the author’s team."
        : "Thank you. Your enquiry has been received and stored securely. Email delivery is not configured, so it will be reviewed in the administration area.",
      errors: null,
    };
  } catch (error) {
    logger.error({ event: "enquiry.submit.failed" }, error);
    return {
      ok: false,
      message: "The enquiry could not be saved. Please try again.",
      errors: null,
    };
  }
}
