import Link from "next/link";
import { cancelSession, createSessions, deleteSession, updateSession } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminHeader, Badge, Flash } from "@/components/admin/ui";
import { SubmitButton } from "@/components/forms";
import { createClient } from "@/lib/supabase/server";
import { addDays, dateKey, formatDayKey, formatTime, timeKey, weekStart, zonedToUtc } from "@/lib/time";
import type { ScheduleSession } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: { week?: string; session?: string; msg?: string; err?: string } };

export default async function AdminSchedule({ searchParams }: Props) {
  const supabase = createClient();
  const today = dateKey(new Date());
  const start = weekStart(/^\d{4}-\d{2}-\d{2}$/.test(searchParams.week ?? "") ? searchParams.week! : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const [{ data: sessions }, { data: classes }, { data: instructors }] = await Promise.all([
    supabase.rpc("get_schedule", { p_from: zonedToUtc(start, "00:00").toISOString(), p_to: zonedToUtc(addDays(start, 7), "00:00").toISOString() }),
    supabase.from("classes").select("id, name, max_participants").eq("is_active", true).order("sort"),
    supabase.from("instructors").select("id, name").eq("is_active", true).order("sort"),
  ]);
  const list = (sessions ?? []) as ScheduleSession[];
  const editing = searchParams.session ? list.find((s) => s.id === searchParams.session) : null;

  return (
    <>
      <AdminHeader title="Schedule" intro="Create, edit and cancel classes. Booked clients are notified automatically of changes." />
      <Flash searchParams={searchParams} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <Link href={`/admin/schedule?week=${addDays(start, -7)}`} className="btn-outline btn-sm">← Prev</Link>
            <p className="font-serif text-xl">{formatDayKey(days[0], { day: "numeric", month: "short" })} – {formatDayKey(days[6], { day: "numeric", month: "short", year: "numeric" })}</p>
            <Link href={`/admin/schedule?week=${addDays(start, 7)}`} className="btn-outline btn-sm">Next →</Link>
          </div>
          <div className="space-y-4">
            {days.map((d) => {
              const daySessions = list.filter((s) => dateKey(s.starts_at) === d);
              return (
                <section key={d} className="rounded-2xl bg-white p-5">
                  <h2 className="font-serif text-lg">{formatDayKey(d, { weekday: "long", day: "numeric", month: "short" })}</h2>
                  {daySessions.length ? (
                    <ul className="mt-3 divide-y divide-charcoal/5">
                      {daySessions.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                          <div className="min-w-[220px]">
                            <span className="font-medium">{formatTime(s.starts_at)}</span> · {s.class_name}
                            <span className="block text-xs text-charcoal/55">{s.instructor_name ?? "No instructor"}{s.room ? ` · ${s.room}` : ""}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            {s.status === "cancelled" ? <Badge tone="bad">Cancelled</Badge> : <Badge tone={s.booked >= s.capacity ? "warn" : "good"}>{s.booked}/{s.capacity} booked</Badge>}
                            <Link href={`/admin/bookings?session=${s.id}`} className="text-xs font-medium hover:underline">Roster</Link>
                            {s.status === "scheduled" && <Link href={`/admin/schedule?week=${start}&session=${s.id}`} className="text-xs font-medium hover:underline">Edit</Link>}
                            {s.status === "scheduled" && <ConfirmButton action={cancelSession.bind(null, s.id)} label="Cancel" confirmText="Cancel this class? Booked clients get their session back and are notified." />}
                            {s.booked === 0 && <ConfirmButton action={deleteSession.bind(null, s.id)} label="Delete" confirmText="Delete this class permanently?" />}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-2 text-sm text-charcoal/45">No classes.</p>}
                </section>
              );
            })}
          </div>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          {editing ? (
            <form action={updateSession.bind(null, editing.id)} className="space-y-4 rounded-2xl bg-white p-6">
              <h2 className="text-xl">Edit {editing.class_name}</h2>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="e-date">Date</label><input id="e-date" name="date" type="date" required defaultValue={dateKey(editing.starts_at)} className="field" /></div>
                <div><label className="label" htmlFor="e-time">Time</label><input id="e-time" name="time" type="time" required defaultValue={timeKey(editing.starts_at)} className="field" /></div>
              </div>
              <div>
                <label className="label" htmlFor="e-ins">Instructor</label>
                <select id="e-ins" name="instructor_id" defaultValue={editing.instructor_id ?? ""} className="field">
                  <option value="">— None —</option>
                  {instructors?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div><label className="label" htmlFor="e-cap">Capacity</label><input id="e-cap" name="capacity" type="number" min={Math.max(editing.booked, 1)} required defaultValue={editing.capacity} className="field" /></div>
              <div className="flex gap-2">
                <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
                <Link href={`/admin/schedule?week=${start}`} className="btn-outline">Close</Link>
              </div>
            </form>
          ) : (
            <form action={createSessions} className="space-y-4 rounded-2xl bg-white p-6">
              <h2 className="text-xl">Add classes</h2>
              <div>
                <label className="label" htmlFor="n-class">Class *</label>
                <select id="n-class" name="class_id" required className="field">
                  {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="n-ins">Instructor</label>
                <select id="n-ins" name="instructor_id" className="field">
                  <option value="">— None —</option>
                  {instructors?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="n-date">Date *</label><input id="n-date" name="date" type="date" required min={today} defaultValue={today} className="field" /></div>
                <div><label className="label" htmlFor="n-time">Time *</label><input id="n-time" name="time" type="time" required defaultValue="09:00" className="field" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="n-cap">Capacity</label><input id="n-cap" name="capacity" type="number" min={1} placeholder="Class default" className="field" /></div>
                <div><label className="label" htmlFor="n-rep">Repeat weekly</label><input id="n-rep" name="repeat_weeks" type="number" min={1} max={26} defaultValue={1} className="field" /></div>
              </div>
              <div><label className="label" htmlFor="n-room">Room</label><input id="n-room" name="room" className="field" placeholder="e.g. Studio 1" /></div>
              <SubmitButton className="btn-primary w-full" pendingLabel="Adding…">Add to schedule</SubmitButton>
              <p className="text-xs text-charcoal/55">“Repeat weekly” creates the same class at the same time for that many weeks.</p>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
