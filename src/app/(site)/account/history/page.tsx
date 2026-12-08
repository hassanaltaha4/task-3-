import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, money } from "@/lib/time";

export const metadata: Metadata = { title: "Booking history", robots: { index: false } };

const statusLabel: Record<string, string> = {
  booked: "Booked",
  cancelled: "Cancelled",
  late_cancel: "Late cancel",
  attended: "Attended",
  no_show: "No-show",
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

type Row = { id: string; status: string; created_at: string; session: { starts_at: string; class: { name: string } } };

export default async function HistoryPage() {
  const { user } = await requireUser();
  const supabase = createClient();
  const [{ data: bookings }, { data: payments }] = await Promise.all([
    supabase.from("bookings").select("id, status, created_at, session:class_sessions(starts_at, class:classes(name))").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("payments").select("id, amount_cents, currency, status, provider, created_at, package:packages(name)").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
  ]);
  const rows = ((bookings ?? []) as unknown as Row[]).sort((a, b) => b.session.starts_at.localeCompare(a.session.starts_at));

  return (
    <div className="grid gap-14 lg:grid-cols-2">
      <section>
        <h2 className="text-3xl">Bookings</h2>
        <ul className="mt-6 divide-y divide-charcoal/10 rounded-2xl bg-white">
          {rows.length ? rows.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-medium">{b.session.class.name}</p>
                <p className="text-sm text-charcoal/60">{formatDateTime(b.session.starts_at)}</p>
              </div>
              <span className="chip">{statusLabel[b.status] ?? b.status}</span>
            </li>
          )) : <li className="p-6 text-charcoal/60">No bookings yet.</li>}
        </ul>
      </section>
      <section>
        <h2 className="text-3xl">Payments</h2>
        <ul className="mt-6 divide-y divide-charcoal/10 rounded-2xl bg-white">
          {payments?.length ? payments.map((p) => {
            const pkg = p.package as unknown as { name: string } | null;
            return (
              <li key={p.id} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-medium">{pkg?.name ?? "Package"}</p>
                  <p className="text-sm text-charcoal/60">{formatDate(p.created_at, { day: "numeric", month: "short", year: "numeric" })} · {money(p.amount_cents, p.currency)}</p>
                </div>
                <span className="chip">{statusLabel[p.status] ?? p.status}</span>
              </li>
            );
          }) : <li className="p-6 text-charcoal/60">No payments yet.</li>}
        </ul>
      </section>
    </div>
  );
}
