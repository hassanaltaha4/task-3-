"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { bookSession, cancelBooking, rescheduleBooking } from "@/app/actions/booking";
import type { FormState } from "@/app/actions/auth";
import { addDays, dateKey, formatDayKey, formatTime } from "@/lib/time";
import type { ScheduleSession } from "@/lib/types";
import { ChevronLeft, ChevronRight, Close } from "./icons";
import { Notice } from "./ui";

type Props = {
  sessions: ScheduleSession[];
  weekStart: string;
  today: string;
  classes: { slug: string; name: string }[];
  instructors: { id: string; name: string }[];
  initialClass: string;
  myBookings: Record<string, string>;
  signedIn: boolean;
  demo: boolean;
  reschedule: { bookingId: string; label: string } | null;
  policy: string;
};

export function ScheduleBoard(props: Props) {
  const { sessions, weekStart, today, myBookings, signedIn, demo, reschedule } = props;
  const router = useRouter();
  const [classFilter, setClassFilter] = useState(props.initialClass);
  const [instructorFilter, setInstructorFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const [activeDay, setActiveDay] = useState(days.includes(today) ? today : days[0]);
  const [selected, setSelected] = useState<ScheduleSession | null>(null);
  const [result, setResult] = useState<FormState | null>(null);
  const [pending, startTransition] = useTransition();

  const levels = useMemo(() => Array.from(new Set(sessions.map((s) => s.level))), [sessions]);
  const filtered = sessions.filter(
    (s) =>
      (!classFilter || s.class_slug === classFilter) &&
      (!instructorFilter || s.instructor_id === instructorFilter) &&
      (!levelFilter || s.level === levelFilter),
  );
  const byDay = (d: string) => filtered.filter((s) => dateKey(s.starts_at) === d);
  const now = Date.now();
  const thisWeek = days.includes(today);

  function act(fn: () => Promise<FormState>) {
    setResult(null);
    startTransition(async () => {
      const r = await fn();
      if (r.error === "signin") {
        router.push(`/login?next=${encodeURIComponent("/schedule")}`);
        return;
      }
      setResult(r);
      if (r.ok) router.refresh();
      if (r.ok && reschedule) router.replace("/account?rescheduled=1");
    });
  }

  function SessionCard({ s }: { s: ScheduleSession }) {
    const spots = s.capacity - s.booked;
    const past = new Date(s.starts_at).getTime() <= now;
    const mine = Boolean(myBookings[s.id]);
    const cancelled = s.status === "cancelled";
    return (
      <button
        type="button"
        disabled={past || cancelled}
        onClick={() => {
          setResult(null);
          setSelected(s);
        }}
        className={`w-full rounded-xl border p-4 text-left transition ${
          mine
            ? "border-sage-dark bg-sage-light"
            : past || cancelled
              ? "cursor-not-allowed border-transparent bg-white/50 opacity-50"
              : "border-transparent bg-white hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
        }`}
      >
        <p className="text-[13px] font-semibold tracking-wide">
          {formatTime(s.starts_at)} <span className="font-normal text-charcoal/50">– {formatTime(s.ends_at)}</span>
        </p>
        <p className="mt-1 font-serif text-lg leading-tight">{s.class_name}</p>
        <p className="mt-1 text-xs text-charcoal/60">{s.instructor_name ?? "Instructor TBC"}</p>
        <p className={`mt-3 text-[11px] font-medium uppercase tracking-[0.1em] ${cancelled ? "text-red-700" : mine ? "text-sage-dark" : spots <= 0 ? "text-charcoal/50" : spots <= 2 ? "text-gold-dark" : "text-sage-dark"}`}>
          {cancelled ? "Cancelled" : mine ? "✓ You're booked" : past ? "Finished" : spots <= 0 ? "Full" : `${spots} spot${spots === 1 ? "" : "s"} left`}
        </p>
      </button>
    );
  }

  return (
    <div>
      {/* Week navigation + filters */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/schedule?week=${addDays(weekStart, -7)}`} scroll={false} aria-label="Previous week" className={`rounded-full border border-charcoal/15 p-2 hover:bg-white ${thisWeek ? "pointer-events-none opacity-30" : ""}`} aria-disabled={thisWeek}>
            <ChevronLeft />
          </Link>
          <h2 className="min-w-[14rem] text-center font-serif text-2xl">
            {formatDayKey(days[0], { day: "numeric", month: "short" })} – {formatDayKey(days[6], { day: "numeric", month: "short", year: "numeric" })}
          </h2>
          <Link href={`/schedule?week=${addDays(weekStart, 7)}`} scroll={false} aria-label="Next week" className="rounded-full border border-charcoal/15 p-2 hover:bg-white">
            <ChevronRight />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select aria-label="Filter by class" className="field py-2.5 text-sm" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All classes</option>
            {props.classes.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <select aria-label="Filter by instructor" className="field py-2.5 text-sm" value={instructorFilter} onChange={(e) => setInstructorFilter(e.target.value)}>
            <option value="">All instructors</option>
            {props.instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <select aria-label="Filter by level" className="field py-2.5 text-sm" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            <option value="">All levels</option>
            {levels.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </div>

      {reschedule && (
        <div className="mt-6">
          <Notice>Rescheduling <strong>{reschedule.label}</strong> — choose a new class below. <Link href="/account" className="underline">Cancel rescheduling</Link></Notice>
        </div>
      )}
      {result && !selected && <div className="mt-6"><Notice tone={result.ok ? "success" : "error"}>{result.message ?? result.error}</Notice></div>}

      {/* Mobile: day tabs */}
      <div className="mt-8 xl:hidden">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none]" role="tablist">
          {days.map((d) => (
            <button
              key={d}
              role="tab"
              aria-selected={activeDay === d}
              onClick={() => setActiveDay(d)}
              className={`flex min-w-[64px] flex-col items-center rounded-xl px-3 py-3 transition ${activeDay === d ? "bg-charcoal text-ivory" : "bg-white"}`}
            >
              <span className="text-[11px] uppercase tracking-[0.12em] opacity-70">{formatDayKey(d, { weekday: "short" })}</span>
              <span className="font-serif text-xl">{formatDayKey(d, { day: "numeric" })}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 space-y-3">
          {byDay(activeDay).length ? byDay(activeDay).map((s) => <SessionCard key={s.id} s={s} />) : <p className="py-10 text-center text-charcoal/55">No classes match on this day.</p>}
        </div>
      </div>

      {/* Desktop: weekly calendar */}
      <div className="mt-10 hidden grid-cols-7 gap-3 xl:grid">
        {days.map((d) => (
          <div key={d} className={`rounded-2xl p-3 ${d === today ? "bg-beige/70" : "bg-beige/30"}`}>
            <div className="mb-3 px-1 text-center">
              <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/60">{formatDayKey(d, { weekday: "long" })}</p>
              <p className="font-serif text-2xl">{formatDayKey(d, { day: "numeric", month: "short" })}</p>
            </div>
            <div className="space-y-2.5">
              {byDay(d).map((s) => <SessionCard key={s.id} s={s} />)}
              {!byDay(d).length && <p className="py-6 text-center text-xs text-charcoal/40">—</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Booking dialog */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="book-title" onClick={() => !pending && setSelected(null)}>
          <div className="w-full max-w-md rounded-t-3xl bg-ivory p-8 shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">{formatDayKey(dateKey(selected.starts_at), { weekday: "long", day: "numeric", month: "long" })}</p>
                <h3 id="book-title" className="mt-2 text-3xl">{selected.class_name}</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="-mr-2 -mt-2 p-2"><Close /></button>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="label">Time</dt><dd>{formatTime(selected.starts_at)} – {formatTime(selected.ends_at)}</dd></div>
              <div><dt className="label">Instructor</dt><dd>{selected.instructor_name ?? "TBC"}</dd></div>
              <div><dt className="label">Level</dt><dd>{selected.level}</dd></div>
              <div><dt className="label">Availability</dt><dd>{Math.max(selected.capacity - selected.booked, 0)} of {selected.capacity} spots</dd></div>
            </dl>
            <p className="mt-6 text-xs leading-relaxed text-charcoal/60">{props.policy}</p>

            {result && <div className="mt-5"><Notice tone={result.ok ? "success" : "error"}>{result.message ?? result.error}</Notice></div>}

            <div className="mt-7 flex flex-col gap-3">
              {result?.ok ? (
                <>
                  <Link href="/account" className="btn-primary">View my bookings</Link>
                  <button type="button" className="btn-outline" onClick={() => { setSelected(null); setResult(null); }}>Keep browsing</button>
                </>
              ) : demo ? (
                <Notice>Booking is disabled in demo mode.</Notice>
              ) : !signedIn ? (
                <>
                  <Link href="/login?next=/schedule" className="btn-primary">Sign in to book</Link>
                  <Link href="/signup?next=/schedule" className="btn-outline">Create an account</Link>
                </>
              ) : myBookings[selected.id] ? (
                <button type="button" className="btn-outline" disabled={pending} onClick={() => act(() => cancelBooking(myBookings[selected.id]))}>
                  {pending ? "Cancelling…" : "Cancel my booking"}
                </button>
              ) : selected.capacity - selected.booked <= 0 ? (
                <button type="button" className="btn-primary" disabled>Class full</button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={pending}
                  onClick={() => act(() => (reschedule ? rescheduleBooking(reschedule.bookingId, selected.id) : bookSession(selected.id)))}
                >
                  {pending ? "Booking…" : reschedule ? "Move my booking here" : "Confirm booking"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
