import "server-only";
import { getContent } from "./data";
import { env } from "./env";
import { createAdminClient } from "./supabase/server";

/*
 * Notifications: every message is logged in the `notifications` table and
 * delivered by
 *   - email via Resend      (RESEND_API_KEY + EMAIL_FROM)
 *   - WhatsApp via Meta     (WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID), only to
 *     customers who opted in and have a phone number.
 * Missing keys are not errors: the message is logged as "skipped".
 *
 * Note: Meta only allows free-form WhatsApp messages inside a 24h customer
 * service window. For reminders outside it, create approved message templates
 * in Meta Business Manager and switch `sendWhatsApp` to the template API.
 */

export type NotificationType =
  | "booking_confirmed"
  | "booking_cancelled"
  | "class_reminder"
  | "membership_expiring"
  | "payment_succeeded"
  | "schedule_changed";

async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "skipped" as const;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Studio <onboarding@resend.dev>",
      to,
      subject,
      text,
      html: emailHtml(subject, text),
    }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${await res.text()}`);
  return "sent" as const;
}

async function sendWhatsApp(phone: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return "skipped" as const;
  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone.replace(/[^\d]/g, ""),
      type: "text",
      text: { body: text },
    }),
  });
  if (!res.ok) throw new Error(`WhatsApp failed: ${res.status} ${await res.text()}`);
  return "sent" as const;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function emailHtml(subject: string, text: string) {
  return `<!doctype html><html><body style="margin:0;background:#F8F5F0;font-family:Helvetica,Arial,sans-serif;color:#292929">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px">
    <p style="font-family:Georgia,serif;font-size:22px;margin:0 0 24px">${escapeHtml(subject)}</p>
    <div style="background:#fff;padding:28px;border-radius:4px;line-height:1.6;font-size:15px;white-space:pre-line">${escapeHtml(text)}</div>
    <p style="font-size:12px;color:#7a7a7a;margin-top:24px"><a style="color:#94784F" href="${env.siteUrl}/account">Manage your bookings</a></p>
  </div></body></html>`;
}

export async function notify(userId: string, type: NotificationType, subject: string, body: string) {
  const db = createAdminClient();
  if (!db) return;
  const { data: profile } = await db
    .from("profiles")
    .select("email, phone, full_name, whatsapp_opt_in")
    .eq("id", userId)
    .single();
  if (!profile) return;

  const { settings } = await getContent();
  const greeting = profile.full_name ? `Hi ${profile.full_name.split(" ")[0]},\n\n` : "";
  const text = `${greeting}${body}\n\n— ${settings.studio_name}`;

  const deliveries: { channel: "email" | "whatsapp"; run: () => Promise<"sent" | "skipped"> }[] = [];
  if (profile.email) deliveries.push({ channel: "email", run: () => sendEmail(profile.email!, subject, text) });
  if (profile.phone && profile.whatsapp_opt_in) {
    deliveries.push({ channel: "whatsapp", run: () => sendWhatsApp(profile.phone!, `${subject}\n\n${text}`) });
  }

  for (const d of deliveries) {
    let status: string = "failed";
    let error: string | null = null;
    try {
      status = await d.run();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    await db.from("notifications").insert({ user_id: userId, channel: d.channel, type, subject, body: text, status, error });
  }
}
