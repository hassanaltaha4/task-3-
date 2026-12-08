import Link from "next/link";
import { recordManualPayment, saveCustomerNotes, setRole } from "@/app/actions/admin";
import { AdminHeader, Badge, Flash, Table, Td } from "@/components/admin/ui";
import { SubmitButton } from "@/components/forms";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, money } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { searchParams: { id?: string; q?: string; msg?: string; err?: string } };

export default async function AdminCustomers({ searchParams }: Props) {
  if (searchParams.id) return <CustomerDetail id={searchParams.id} searchParams={searchParams} />;
  const supabase = createClient();
  let query = supabase.from("profiles").select("id, full_name, email, phone, role, created_at").order("created_at", { ascending: false }).limit(300);
  const q = searchParams.q?.trim().replace(/[%,()]/g, "");
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  const [{ data: people }, { data: active }] = await Promise.all([
    query,
    supabase.from("memberships").select("user_id").eq("status", "active").gte("expires_at", new Date().toISOString()),
  ]);
  const activeSet = new Set((active ?? []).map((m) => m.user_id));

  return (
    <>
      <AdminHeader title="Customers" intro="Search members, view their history, grant packages and manage roles." />
      <Flash searchParams={searchParams} />
      <form className="mb-6 flex gap-3">
        <label htmlFor="q" className="sr-only">Search customers</label>
        <input id="q" name="q" defaultValue={searchParams.q} placeholder="Search by name, email or phone" className="field max-w-md py-2.5" />
        <button className="btn-primary btn-sm">Search</button>
      </form>
      <Table head={["Name", "Email", "Phone", "Membership", "Role", "Joined"]} empty={!people?.length}>
        {people?.map((p) => (
          <tr key={p.id} className="hover:bg-ivory/60">
            <Td><Link href={`/admin/customers?id=${p.id}`} className="font-medium hover:underline">{p.full_name || "—"}</Link></Td>
            <Td>{p.email}</Td>
            <Td>{p.phone ?? "—"}</Td>
            <Td>{activeSet.has(p.id) ? <Badge tone="good">Active</Badge> : <Badge>None</Badge>}</Td>
            <Td>{p.role === "admin" ? <Badge tone="warn">Admin</Badge> : p.role}</Td>
            <Td className="text-charcoal/60">{formatDate(p.created_at, { day: "numeric", month: "short", year: "numeric" })}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}

async function CustomerDetail({ id, searchParams }: { id: string; searchParams: Props["searchParams"] }) {
  const supabase = createClient();
  const [{ data: p }, { data: memberships }, { data: bookings }, { data: payments }, { data: packages }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).single(),
    supabase.from("memberships").select("*").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("bookings").select("id, status, session:class_sessions(starts_at, class:classes(name))").eq("user_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("payments").select("id, amount_cents, currency, status, provider, created_at, package:packages(name)").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("packages").select("id, name, price_cents, currency").eq("is_active", true).order("sort"),
  ]);
  if (!p) return <p>Customer not found. <Link href="/admin/customers" className="underline">Back</Link></p>;

  return (
    <>
      <AdminHeader title={p.full_name || p.email} intro={`${p.email} · joined ${formatDate(p.created_at, { day: "numeric", month: "long", year: "numeric" })}`} actions={<Link href="/admin/customers" className="btn-outline btn-sm">← All customers</Link>} />
      <Flash searchParams={searchParams} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-2xl bg-white p-6">
            <h2 className="text-xl">Packages & memberships</h2>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {memberships?.length ? memberships.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="font-medium">{m.name}</span>
                  <span>{m.sessions_total === null ? "Unlimited" : `${m.sessions_total - m.sessions_used} of ${m.sessions_total} left`}</span>
                  <span className="text-charcoal/60">until {formatDate(m.expires_at, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <Badge tone={m.status === "active" ? "good" : "neutral"}>{m.status}</Badge>
                  <Link href={`/admin/memberships?edit=${m.id}`} className="text-xs font-medium hover:underline">Adjust</Link>
                </li>
              )) : <li className="py-3 text-charcoal/50">No packages.</li>}
            </ul>
          </section>
          <section className="rounded-2xl bg-white p-6">
            <h2 className="text-xl">Recent bookings</h2>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {bookings?.length ? bookings.map((b) => {
                const s = b.session as unknown as { starts_at: string; class: { name: string } };
                return <li key={b.id} className="flex justify-between gap-3 py-3"><span>{s.class.name} · {formatDateTime(s.starts_at)}</span><Badge>{b.status.replace("_", " ")}</Badge></li>;
              }) : <li className="py-3 text-charcoal/50">No bookings.</li>}
            </ul>
          </section>
          <section className="rounded-2xl bg-white p-6">
            <h2 className="text-xl">Payments</h2>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {payments?.length ? payments.map((x) => (
                <li key={x.id} className="flex flex-wrap justify-between gap-3 py-3">
                  <span>{(x.package as unknown as { name: string } | null)?.name ?? "Package"}</span>
                  <span>{money(x.amount_cents, x.currency)} · {x.provider}</span>
                  <span className="text-charcoal/60">{formatDate(x.created_at, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <Badge tone={x.status === "paid" ? "good" : x.status === "refunded" ? "warn" : "neutral"}>{x.status}</Badge>
                </li>
              )) : <li className="py-3 text-charcoal/50">No payments.</li>}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <form action={recordManualPayment.bind(null, id)} className="space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-xl">Grant a package</h2>
            <p className="text-xs text-charcoal/55">For payments taken in the studio, by bank transfer or through a local gateway.</p>
            <div>
              <label className="label" htmlFor="g-pkg">Package</label>
              <select id="g-pkg" name="package_id" required className="field">
                {packages?.map((k) => <option key={k.id} value={k.id}>{k.name} — {money(k.price_cents, k.currency)}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="g-amt">Amount paid</label><input id="g-amt" name="amount" type="number" step="0.01" min="0" placeholder="Package price" className="field" /></div>
              <div>
                <label className="label" htmlFor="g-prov">Method</label>
                <select id="g-prov" name="provider" className="field"><option value="manual">Cash / card in studio</option><option value="bank">Bank transfer</option><option value="other">Local gateway</option><option value="complimentary">Complimentary</option></select>
              </div>
            </div>
            <div><label className="label" htmlFor="g-ref">Reference</label><input id="g-ref" name="reference" className="field" placeholder="Receipt no. (optional)" /></div>
            <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">Record & grant</SubmitButton>
          </form>

          <form action={saveCustomerNotes.bind(null, id)} className="space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-xl">Details</h2>
            <div><label className="label" htmlFor="d-name">Name</label><input id="d-name" name="full_name" defaultValue={p.full_name ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="d-phone">Phone</label><input id="d-phone" name="phone" defaultValue={p.phone ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="d-notes">Private notes (injuries, goals…)</label><textarea id="d-notes" name="notes" rows={4} defaultValue={p.notes ?? ""} className="field" /></div>
            <SubmitButton className="btn-outline w-full" pendingLabel="Saving…">Save</SubmitButton>
          </form>

          <form action={setRole.bind(null, id)} className="space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-xl">Role</h2>
            <select name="role" defaultValue={p.role} className="field" aria-label="Role">
              <option value="customer">Customer</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin (full access)</option>
            </select>
            <SubmitButton className="btn-outline w-full" pendingLabel="Saving…">Update role</SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}
