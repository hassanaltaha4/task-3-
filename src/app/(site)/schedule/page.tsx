import type { Metadata } from "next";
import Link from "next/link";
import { ScheduleBoard } from "@/components/schedule-board";
import { Notice, PageHero } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getClasses, getContent, getInstructors, getSchedule, todayKey } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { addDays, weekStart } from "@/lib/time";

export const metadata: Metadata = {
  title: "Class schedule & booking",
  description: "View the weekly Pilates timetable, see available spots and book your class online.",
};

type Props = { searchParams: { week?: string; class?: string; reschedule?: string } };

export default async function SchedulePage({ searchParams }: Props) {
  const today = todayKey();
  const requested = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.week ?? "") ? searchParams.week! : today;
  const start = weekStart(requested);
  const end = addDays(start, 7);

  const [sessions, classes, instructors, current, content] = await Promise.all([
    getSchedule(start, end),
    getClasses(),
    getInstructors(),
    getCurrentUser(),
    getContent(),
  ]);

  let myBookings: Record<string, string> = {};
  let credits: { label: string; remaining: string } | null = null;
  let rescheduleLabel: string | null = null;

  if (current && isSupabaseConfigured) {
    const supabase = createClient();
    const [{ data: bookings }, { data: memberships }] = await Promise.all([
      supabase.from("bookings").select("id, session_id, session:class_sessions(starts_at, class:classes(name))").eq("user_id", current.user.id).eq("status", "booked"),
      supabase.from("memberships").select("name, sessions_total, sessions_used, expires_at").eq("user_id", current.user.id).eq("status", "active").gte("expires_at", new Date().toISOString()),
    ]);
    myBookings = Object.fromEntries((bookings ?? []).map((b) => [b.session_id, b.id]));
    const unlimited = (memberships ?? []).some((m) => m.sessions_total === null);
    const left = (memberships ?? []).reduce((n, m) => n + Math.max((m.sessions_total ?? 0) - m.sessions_used, 0), 0);
    credits = { label: unlimited ? "Unlimited membership active" : `${left} session${left === 1 ? "" : "s"} available`, remaining: unlimited ? "∞" : String(left) };

    if (searchParams.reschedule) {
      const b = (bookings ?? []).find((x) => x.id === searchParams.reschedule) as unknown as { session: { class: { name: string } } } | undefined;
      rescheduleLabel = b ? b.session.class.name : null;
    }
  }

  return (
    <>
      <PageHero eyebrow="Schedule & booking" title="Find your class this week" intro="Choose a class, day, time and instructor. Spots update live and your confirmation arrives instantly." image="https://images.unsplash.com/photo-1747239069226-55382c570116" />
      <section className="container-x py-14 lg:py-20">
        <div className="mb-8 space-y-3">
          {!isSupabaseConfigured && (
            <Notice>Demo mode — this timetable is generated from sample data. Connect Supabase to enable live booking (see README).</Notice>
          )}
          {isSupabaseConfigured && !current && (
            <Notice>
              <Link href="/login?next=/schedule" className="font-medium underline">Sign in</Link> or{" "}
              <Link href="/signup?next=/schedule" className="font-medium underline">create an account</Link> to book. New here? Start with the{" "}
              <Link href="/pricing#intro" className="font-medium underline">introductory package</Link>.
            </Notice>
          )}
          {credits && (
            <Notice tone="success">
              {credits.label}.{" "}
              {credits.remaining === "0" && <Link href="/pricing" className="font-medium underline">Buy a package to book.</Link>}
            </Notice>
          )}
        </div>
        <ScheduleBoard
          sessions={sessions}
          weekStart={start}
          today={today}
          classes={classes.map((c) => ({ slug: c.slug, name: c.name }))}
          instructors={instructors.map((i) => ({ id: i.id, name: i.name }))}
          initialClass={searchParams.class ?? ""}
          myBookings={myBookings}
          signedIn={Boolean(current)}
          demo={!isSupabaseConfigured}
          reschedule={rescheduleLabel && searchParams.reschedule ? { bookingId: searchParams.reschedule, label: rescheduleLabel } : null}
          policy={content.policies.cancellation}
        />
      </section>
    </>
  );
}
