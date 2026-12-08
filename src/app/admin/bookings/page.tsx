import Link from "next/link";
import { adminCancelBooking, setBookingStatus } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminHeader, Badge, Flash, Table, Td } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/server";
import { addDays, dateKey, formatDateTime, formatTime, zonedToUtc } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { searchParams: { session?: string; date?: string; status?: string; msg?: string; err?: string } };

type Row = {
  id: string;
  status: string;
  created_at: string;
  user: { id: string; full_name: string | null; email: string | null } | null;
  session: { id: string; starts_at: string; class: { name: string } };
};

const tone: Record<string, "good" | "warn" | "bad" | "neutral"> = { booked: "good", attended: "good", cancelled: "neutral", late_cancel: "warn", no_show: "bad" };

export default async function AdminBookings({ searchParams }: Props) {
  const supabase = createClient();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.date ?? "") ? searchParams.date! : dateKey(new Date());
  let query = supabase
    .from("bookings")
    .select("id, status, created_at, user:profiles(id, full_name, email), session:class_sessions!inner(id, starts_at, class:classes(name))")
    .order("created_at", { ascending: false })
    .limit(500);

  if (searchParams.session) query = query.eq("session_id", searchParams.session);
  else query = query.gte("session.starts_at", zonedToUtc(date, "00:00").toISOString()).lt("session.starts_at", zonedToUtc(addDays(date, 1), "00:00").toISOString());
  if (searchParams.status) query = query.eq("status", searchParams.status);

  const { data } = await query;
  const rows = ((data ?? []) as unknown as Row[]).sort((a, b) => a.session.starts_at.localeCompare(b.session.starts_at));
  const returnTo = `/admin/bookings?${new URLSearchParams(Object.entries({ session: searchParams.session ?? "", date: searchParams.session ? "" : date, status: searchParams.status ?? "" }).filter(([, v]) => v)).toString()}`;
  const title = searchParams.session && rows[0] ? `${rows[0].session.class.name} · ${formatDateTime(rows[0].session.starts_at)}` : null;

  return (
    <>
      <AdminHeader title="Bookings & attendance" intro={title ?? "Track bookings and cancellations, and mark attendance for each class."} />
      <Flash searchParams={searchParams} />
      <form className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4">
        <div><label className="label" htmlFor="b-date">Class date</label><input id="b-date" type="date" name="date" defaultValue={date} className="field py-2" /></div>
        <div>
          <label className="label" htmlFor="b-status">Status</label>
          <select id="b-status" name="status" defaultValue={searchParams.status ?? ""} className="field py-2">
            <option value="">All</option>
            {Object.keys(tone).map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </div>
        <button className="btn-primary btn-sm">Filter</button>
        {searchParams.session && <Link href="/admin/bookings" className="btn-outline btn-sm">Show all classes</Link>}
      </form>

      <Table head={["Class", "Client", "Status", "Booked on", "Attendance"]} empty={!rows.length}>
        {rows.map((b) => (
          <tr key={b.id}>
            <Td>
              <span className="font-medium">{formatTime(b.session.starts_at)}</span> {b.session.class.name}
              <Link href={`/admin/bookings?session=${b.session.id}`} className="ml-2 text-xs text-gold-dark hover:underline">roster</Link>
            </Td>
            <Td>{b.user ? <Link href={`/admin/customers?id=${b.user.id}`} className="hover:underline">{b.user.full_name || b.user.email}</Link> : "—"}</Td>
            <Td><Badge tone={tone[b.status]}>{b.status.replace("_", " ")}</Badge></Td>
            <Td className="text-charcoal/60">{formatDateTime(b.created_at)}</Td>
            <Td className="whitespace-nowrap">
              {(b.status === "booked" || b.status === "attended" || b.status === "no_show") && (
                <div className="flex gap-3">
                  {b.status !== "attended" && <ConfirmButton action={setBookingStatus.bind(null, b.id, "attended", returnTo)} label="Attended" className="text-xs font-medium text-sage-dark hover:underline" />}
                  {b.status !== "no_show" && <ConfirmButton action={setBookingStatus.bind(null, b.id, "no_show", returnTo)} label="No-show" className="text-xs font-medium text-gold-dark hover:underline" />}
                  {b.status === "booked" && new Date(b.session.starts_at) > new Date() && <ConfirmButton action={adminCancelBooking.bind(null, b.id, returnTo)} label="Cancel" confirmText="Cancel this booking and return the session to the client?" />}
                </div>
              )}
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
