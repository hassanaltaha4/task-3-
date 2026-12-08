import Link from "next/link";
import { adjustMembership } from "@/app/actions/admin";
import { AdminHeader, Badge, Flash, Table, Td } from "@/components/admin/ui";
import { SubmitButton } from "@/components/forms";
import { createClient } from "@/lib/supabase/server";
import { dateKey, formatDate } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { searchParams: { status?: string; edit?: string; msg?: string; err?: string } };

export default async function AdminMemberships({ searchParams }: Props) {
  const supabase = createClient();
  const status = searchParams.status ?? "active";
  let query = supabase.from("memberships").select("*, user:profiles(id, full_name, email)").order("expires_at").limit(500);
  if (status !== "all") query = query.eq("status", status);
  const { data } = await query;
  const editing = searchParams.edit ? (await supabase.from("memberships").select("*, user:profiles(full_name, email)").eq("id", searchParams.edit).single()).data : null;
  const soon = Date.now() + 7 * 86400000;

  return (
    <>
      <AdminHeader title="Memberships & subscriptions" intro="Every package a customer holds. Adjust sessions, extend validity or cancel." />
      <Flash searchParams={searchParams} />

      {editing && (
        <form action={adjustMembership.bind(null, editing.id, "/admin/memberships")} className="mb-8 grid max-w-3xl gap-4 rounded-2xl bg-white p-6 sm:grid-cols-4">
          <h2 className="text-xl sm:col-span-4">{editing.name} — {editing.user?.full_name || editing.user?.email}</h2>
          <div><label className="label" htmlFor="m-used">Sessions used</label><input id="m-used" name="sessions_used" type="number" min={0} defaultValue={editing.sessions_used} className="field" /></div>
          <div><label className="label">Total</label><p className="py-3">{editing.sessions_total ?? "Unlimited"}</p></div>
          <div><label className="label" htmlFor="m-exp">Expires</label><input id="m-exp" name="expires_at" type="date" defaultValue={dateKey(editing.expires_at)} className="field" /></div>
          <div>
            <label className="label" htmlFor="m-status">Status</label>
            <select id="m-status" name="status" defaultValue={editing.status} className="field"><option>active</option><option>expired</option><option>cancelled</option></select>
          </div>
          <div className="flex gap-2 sm:col-span-4">
            <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
            <Link href="/admin/memberships" className="btn-outline">Close</Link>
          </div>
        </form>
      )}

      <div className="mb-4 flex gap-2">
        {["active", "expired", "cancelled", "all"].map((s) => (
          <Link key={s} href={`/admin/memberships?status=${s}`} className={`btn-sm btn ${status === s ? "bg-charcoal text-ivory" : "bg-white"}`}>{s}</Link>
        ))}
      </div>
      <Table head={["Customer", "Package", "Sessions", "Expires", "Status", ""]} empty={!data?.length}>
        {data?.map((m) => (
          <tr key={m.id}>
            <Td><Link href={`/admin/customers?id=${m.user?.id}`} className="hover:underline">{m.user?.full_name || m.user?.email}</Link></Td>
            <Td>{m.name}</Td>
            <Td>{m.sessions_total === null ? `${m.sessions_used} used · unlimited` : `${m.sessions_total - m.sessions_used} of ${m.sessions_total} left`}</Td>
            <Td>
              {formatDate(m.expires_at, { day: "numeric", month: "short", year: "numeric" })}
              {m.status === "active" && new Date(m.expires_at).getTime() < soon && <span className="ml-2"><Badge tone="warn">Expiring</Badge></span>}
            </Td>
            <Td><Badge tone={m.status === "active" ? "good" : "neutral"}>{m.status}</Badge></Td>
            <Td><Link href={`/admin/memberships?status=${status}&edit=${m.id}`} className="text-xs font-medium hover:underline">Adjust</Link></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
