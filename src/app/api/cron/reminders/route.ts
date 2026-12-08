import { NextResponse } from "next/server";
import { notify } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/*
 * Run every hour (vercel.json schedules it on Vercel). It:
 *  - reminds customers about classes starting in the next 24 hours
 *  - warns about memberships expiring within 5 days
 *  - marks expired memberships as expired
 * Protected by CRON_SECRET (sent as "Authorization: Bearer <secret>").
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "Not configured" }, { status: 501 });

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 3600 * 1000);
  let reminders = 0;
  let expiring = 0;

  const { data: upcoming } = await db
    .from("bookings")
    .select("id, user_id, session:class_sessions!inner(starts_at, status, class:classes(name))")
    .eq("status", "booked")
    .eq("reminder_sent", false)
    .gte("session.starts_at", now.toISOString())
    .lte("session.starts_at", in24h.toISOString());

  for (const b of upcoming ?? []) {
    const s = b.session as unknown as { starts_at: string; status: string; class: { name: string } };
    if (s.status !== "scheduled") continue;
    await notify(b.user_id, "class_reminder", `Reminder: ${s.class.name}`, `See you soon! You're booked into ${s.class.name} on ${formatDateTime(s.starts_at)}. Please arrive 5–10 minutes early.`);
    await db.from("bookings").update({ reminder_sent: true }).eq("id", b.id);
    reminders++;
  }

  const in5d = new Date(now.getTime() + 5 * 86400 * 1000);
  const { data: soon } = await db
    .from("memberships")
    .select("id, user_id, name, expires_at")
    .eq("status", "active")
    .eq("expiry_notified", false)
    .gte("expires_at", now.toISOString())
    .lte("expires_at", in5d.toISOString());

  for (const m of soon ?? []) {
    await notify(m.user_id, "membership_expiring", `Your ${m.name} expires soon`, `Your ${m.name} expires on ${formatDateTime(m.expires_at)}. Renew any time on our pricing page to keep your practice going.`);
    await db.from("memberships").update({ expiry_notified: true }).eq("id", m.id);
    expiring++;
  }

  await db.from("memberships").update({ status: "expired" }).eq("status", "active").lt("expires_at", now.toISOString());

  return NextResponse.json({ reminders, expiring });
}
