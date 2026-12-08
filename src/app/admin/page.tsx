import Link from "next/link";
import { AdminHeader, BarChart, RankList, StatTile } from "@/components/admin/ui";
import { isStripeConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { addDays, dateKey, formatDayKey, money, zonedToUtc } from "@/lib/time";
import type { ScheduleSession } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const supabase = createClient();
  const today = dateKey(new Date());
  const from14 = addDays(today, -13);
  const from30 = addDays(today, -29);
  const monthStart = `${today.slice(0, 7)}-01`;
  const sixMonthsAgo = (() => {
    const d = new Date(`${monthStart}T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - 5);
    return d.toISOString().slice(0, 10);
  })();
  const nowIso = new Date().toISOString();

  const [members, active, bookings, payments, sessions, unread] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "active").gte("expires_at", nowIso),
    supabase.from("bookings").select("created_at, status").gte("created_at", zonedToUtc(sixMonthsAgo, "00:00").toISOString()).limit(20000),
    supabase.from("payments").select("amount_cents, paid_at").eq("status", "paid").gte("paid_at", zonedToUtc(sixMonthsAgo, "00:00").toISOString()).limit(20000),
    supabase.rpc("get_schedule", { p_from: zonedToUtc(from30, "00:00").toISOString(), p_to: zonedToUtc(addDays(today, 1), "00:00").toISOString() }),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false),
  ]);

  const bookingRows = bookings.data ?? [];
  const paymentRows = payments.data ?? [];
  const sessionRows = ((sessions.data ?? []) as ScheduleSession[]).filter((s) => s.status === "scheduled");

  const bookingsToday = bookingRows.filter((b) => dateKey(b.created_at) === today).length;
  const bookingsMonth = bookingRows.filter((b) => dateKey(b.created_at) >= monthStart).length;
  const revenueMonth = paymentRows.filter((p) => p.paid_at && dateKey(p.paid_at) >= monthStart).reduce((n, p) => n + p.amount_cents, 0);

  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(from14, i);
    return { label: formatDayKey(d, { day: "numeric", month: "short" }), value: bookingRows.filter((b) => dateKey(b.created_at) === d).length };
  });

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${sixMonthsAgo}T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + i);
    const key = d.toISOString().slice(0, 7);
    return {
      label: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(d),
      value: paymentRows.filter((p) => p.paid_at && dateKey(p.paid_at).startsWith(key)).reduce((n, p) => n + p.amount_cents, 0),
    };
  });

  const capacity = sessionRows.reduce((n, s) => n + s.capacity, 0);
  const booked = sessionRows.reduce((n, s) => n + s.booked, 0);
  const occupancy = capacity ? Math.round((booked / capacity) * 100) : 0;

  const byClass = new Map<string, { booked: number; capacity: number }>();
  for (const s of sessionRows) {
    const c = byClass.get(s.class_name) ?? { booked: 0, capacity: 0 };
    c.booked += s.booked;
    c.capacity += s.capacity;
    byClass.set(s.class_name, c);
  }
  const popular = Array.from(byClass, ([label, v]) => ({ label, value: v.booked })).sort((a, b) => b.value - a.value).slice(0, 6);
  const occByClass = Array.from(byClass, ([label, v]) => ({ label, value: v.capacity ? Math.round((v.booked / v.capacity) * 100) : 0 })).sort((a, b) => b.value - a.value).slice(0, 6);

  return (
    <>
      <AdminHeader
        title="Overview"
        intro="Business at a glance. Figures use your studio timezone."
        actions={<><Link href="/admin/schedule" className="btn-primary btn-sm">Manage schedule</Link><Link href="/admin/bookings" className="btn-outline btn-sm">Today's attendance</Link></>}
      />
      {!isStripeConfigured && <p className="mb-6 rounded-lg bg-gold/10 px-4 py-3 text-sm">Stripe is not connected yet — customers can't pay online. You can still record in-studio payments from a customer's page.</p>}
      {unread.count ? <p className="mb-6 rounded-lg bg-sage-light px-4 py-3 text-sm">{unread.count} unanswered message{unread.count > 1 ? "s" : ""}. <Link href="/admin/messages" className="underline">View</Link></p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile label="Total members" value={String(members.count ?? 0)} />
        <StatTile label="Active memberships" value={String(active.count ?? 0)} />
        <StatTile label="Revenue this month" value={money(revenueMonth)} />
        <StatTile label="Bookings today" value={String(bookingsToday)} sub="Bookings made today" />
        <StatTile label="Bookings this month" value={String(bookingsMonth)} />
        <StatTile label="Class occupancy" value={`${occupancy}%`} sub="Last 30 days, all classes" />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <BarChart title="Daily bookings — last 14 days" data={daily} />
        <BarChart title="Revenue — last 6 months" data={months} format={(n) => money(n)} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <RankList title="Most popular classes — bookings, last 30 days" data={popular} />
        <RankList title="Occupancy by class — last 30 days" data={occByClass} format={(n) => `${n}%`} max={100} />
      </div>
    </>
  );
}
