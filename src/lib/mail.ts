/**
 * Sends the one kind of email Code Hub has: the password reset link. It calls Resend's HTTP API with fetch, so there is
 * no mail package to install. Set both of these to turn it on:
 *
 *   RESEND_API_KEY   from resend.com > API Keys
 *   EMAIL_FROM       a sender on a domain you verified in Resend, e.g. Code Hub <no-reply@yourdomain.com>
 *
 * Without them, password reset is off in production. In development the link is printed in the server console so you
 * can try it without an email account.
 */
import { SITE_NAME } from "./site";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** "Forgot password" is offered when email can be sent, or in development where the link goes to the console. */
export const passwordResetEnabled = () => emailConfigured() || process.env.NODE_ENV !== "production";

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The subject, plain text and HTML of the reset email. Kept apart from sending so it can be tested. */
export function resetEmail(url: string) {
  const subject = `Reset your ${SITE_NAME} password`;
  const text = [
    `Someone asked to reset the password for your ${SITE_NAME} account.`,
    "",
    "Open this link to choose a new password. It works once and expires in 1 hour:",
    url,
    "",
    "If this was not you, ignore this email. Your password stays the same.",
  ].join("\n");
  const safe = escapeHtml(url);
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#18181b">
<p>Someone asked to reset the password for your ${escapeHtml(SITE_NAME)} account.</p>
<p><a href="${safe}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Choose a new password</a></p>
<p>The link works once and expires in 1 hour. If the button does not work, paste this address into your browser:<br><span style="word-break:break-all">${safe}</span></p>
<p style="color:#71717a">If this was not you, ignore this email. Your password stays the same.</p></div>`;
  return { subject, text, html };
}

export async function sendResetEmail(to: string, url: string): Promise<void> {
  if (!emailConfigured()) {
    // Development only (production never gets here without the keys): show the link instead of sending it.
    console.info(`[Code Hub] Password reset link for ${to}: ${url}`);
    return;
  }
  const { subject, text, html } = resetEmail(url);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
}
