import type { Metadata } from "next";
import Link from "next/link";
import { BookingActions } from "@/components/booking-actions";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getContent } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

type Upcoming = {
  id: string;
  session: { starts_at: string; class: { name: string }; instructor: { name: string } | null; status: string };
};

export default async function AccountPage({ searchParams }: { searchParams: { purchase?: string; rescheduled?: string; denied?: string } }) {
  const { user } = await requireUser();
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const [{ data: memberships }, { data: bookings }, content] = await Promise.all([
    supabase.from("memberships").select("*").eq("user_id", user.id).eq("status", "active").gte("expires_at", nowIso).order("expires_at"),
    supabase
      .from("bookings")
      .select("id, session:class_sessions!inner(starts_at, status, class:classes(name), instructor:instructors(name))")
      .eq("user_id", user.id)
      .eq("status", "booked")
      .gte("session.starts_at", nowIso),
    getContent(),
  ]);
  const upcoming = ((bookings ?? []) as unknown as Upcoming[]).sort((a, b) => a.session.starts_at.localeCompare(b.session.starts_at));
  const windowMs = content.policies.cancel_window_hours * 3600 * 1000;

  return (
    <div className="space-y-14">
      {searchParams.purchase === "success" && (
        <Notice tone="success">Thank you for your purchase! Your sessions appear below as soon as payment is confirmed (usually a few seconds — refresh if needed).</Notice>
      )}
      {searchParams.rescheduled && <Notice tone="success">Your booking has been moved.</Notice>}
      {searchParams.denied && <Notice tone="error">You don't have access to the admin dashboard.</Notice>}

      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl">My packages</h2>
          <Link href="/pricing" className="link-underline text-sm font-medium">Buy more</Link>
        </div>
        {memberships?.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {memberships.map((m) => {
              const left = m.sessions_total === null ? null : m.sessions_total - m.sessions_used;
              const pct = m.sessions_total ? (m.sessions_used / m.sessions_total) * 100 : 0;
              return (
                <div key={m.id} className="card p-7">
                  <p className="eyebrow">{m.name}</p>
                  <p className="mt-4 font-serif text-5xl">{left ?? "∞"}</p>
                  <p className="text-sm text-charcoal/60">{left === null ? "Unlimited classes" : `of ${m.sessions_total} sessions remaining`}</p>
                  {m.sessions_total !== null && (
                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={m.sessions_used} aria-valuemin={0} aria-valuemax={m.sessions_total} aria-label="Sessions used">
                      <div className="h-full rounded-full bg-sage-dark" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  <p className="mt-5 text-xs text-charcoal/55">Valid until {formatDate(m.expires_at, { day: "numeric", month: "long", year: "numeric" })}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card mt-6 p-8">
            <p className="text-charcoal/70">You don't have an active package yet.</p>
            <Link href="/pricing" className="btn-primary mt-5">Choose a package</Link>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl">Upcoming classes</h2>
          <Link href="/schedule" className="link-underline text-sm font-medium">Book a class</Link>
        </div>
        {upcoming.length ? (
          <ul className="mt-6 divide-y divide-charcoal/10 rounded-2xl bg-white">
            {upcoming.map((b) => {
              const freeCancel = new Date(b.session.starts_at).getTime() - Date.now() >= windowMs;
              return (
                <li key={b.id} className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-serif text-xl">{b.session.class.name}</p>
                    <p className="mt-1 text-sm text-charcoal/65">
                      {formatDateTime(b.session.starts_at)}
                      {b.session.instructor && ` · ${b.session.instructor.name}`}
                    </p>
                    {b.session.status === "cancelled" && <p className="mt-1 text-sm text-red-700">This class has been cancelled by the studio.</p>}
                    {!freeCancel && <p className="mt-1 text-xs text-gold-dark">Inside the {content.policies.cancel_window_hours}h window — cancelling now uses the session.</p>}
                  </div>
                  <BookingActions bookingId={b.id} canReschedule={freeCancel} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="card mt-6 p-8">
            <p className="text-charcoal/70">No upcoming classes booked.</p>
            <Link href="/schedule" className="btn-primary mt-5">View the schedule</Link>
          </div>
        )}
        <p className="mt-4 text-xs text-charcoal/55">{content.policies.cancellation}</p>
      </section>
    </div>
  );
}
