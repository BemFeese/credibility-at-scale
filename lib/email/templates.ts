import "server-only";

import { site } from "@/lib/config/site";

/**
 * Plain-text and HTML email bodies.
 *
 * The copy never claims that an enquiry has been answered or that a
 * subscription is active before the recipient confirms. Every message includes
 * a way to stop receiving mail.
 */

export type EnquiryEmailInput = {
  name: string;
  email: string;
  organisation: string | null;
  category: string;
  subject: string;
  message: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function paragraphs(value: string): string {
  return value
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, "<br />")}</p>`)
    .join("");
}

export function enquiryNotification(input: EnquiryEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const category = input.category.replace(/-/g, " ");
  const subject = `[${site.name}] ${category}: ${input.subject}`;

  const text = [
    `A new enquiry was submitted through ${site.name}.`,
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Organisation: ${input.organisation ?? "Not supplied"}`,
    `Category: ${category}`,
    `Subject: ${input.subject}`,
    "",
    "Message:",
    input.message,
    "",
    "Reply directly to this message to answer the sender.",
  ].join("\n");

  const html = `
    <h1>New website enquiry</h1>
    <p>A new enquiry was submitted through ${escapeHtml(site.name)}.</p>
    <table cellpadding="6" cellspacing="0" border="0">
      <tr><th align="left">Name</th><td>${escapeHtml(input.name)}</td></tr>
      <tr><th align="left">Email</th><td>${escapeHtml(input.email)}</td></tr>
      <tr><th align="left">Organisation</th><td>${escapeHtml(input.organisation ?? "Not supplied")}</td></tr>
      <tr><th align="left">Category</th><td>${escapeHtml(category)}</td></tr>
      <tr><th align="left">Subject</th><td>${escapeHtml(input.subject)}</td></tr>
    </table>
    <h2>Message</h2>
    ${paragraphs(input.message)}
    <p>Reply directly to this message to answer the sender.</p>
  `.trim();

  return { subject, text, html };
}

export function newsletterConfirmation(
  email: string,
  confirmUrl: string,
  unsubscribeUrl: string,
): { subject: string; text: string; html: string } {
  const subject = `Confirm your ${site.name} book updates`;

  const text = [
    `You asked to receive occasional updates about ${site.name} by ${site.author}.`,
    "",
    "Confirm your subscription:",
    confirmUrl,
    "",
    "If you did not ask for these updates, ignore this message. No updates will be sent unless you confirm.",
    "",
    "You can stop receiving updates at any time:",
    unsubscribeUrl,
    "",
    `This message was sent to ${email}.`,
  ].join("\n");

  const html = `
    <h1>Confirm your book updates</h1>
    <p>You asked to receive occasional updates about <strong>${escapeHtml(site.name)}</strong> by ${escapeHtml(site.author)}.</p>
    <p><a href="${escapeHtml(confirmUrl)}">Confirm your subscription</a></p>
    <p>If you did not ask for these updates, ignore this message. No updates will be sent unless you confirm.</p>
    <p>You can <a href="${escapeHtml(unsubscribeUrl)}">stop receiving updates at any time</a>.</p>
    <p>This message was sent to ${escapeHtml(email)}.</p>
  `.trim();

  return { subject, text, html };
}
