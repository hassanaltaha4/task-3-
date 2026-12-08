import Link from "next/link";
import { refundPayment } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminHeader, Badge, Flash, StatTile, Table, Td } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, money } from "@/lib/time";

export const dynamic = "force-dynamic";

const tone: Record<string, "good" | "warn" | "bad" | "neutral"> = { paid: "good", pending: "neutral", failed: "bad", refunded: "warn" };

export default async function AdminPayments({ searchParams }: { searchParams: { status?: string; msg?: string; err?: string } }) {
  const supabase = createClient();
  let query = supabase.from("payments").select("*, user:profiles(id, full_name, email), package:packages(name)").order("created_at", { ascending: false }).limit(500);
  if (searchParams.status) query = query.eq("status", searchParams.status);
  const { data } = await query;
  const paid = (data ?? []).filter((p) => p.status === "paid");
  const refunded = (data ?? []).filter((p) => p.status === "refunded");

  return (
    <>
      <AdminHeader title="Payments" intro="All transactions — online (Stripe) and recorded in-studio. Card details are never stored here." />
      <Flash searchParams={searchParams} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatTile label="Paid (shown)" value={money(paid.reduce((n, p) => n + p.amount_cents, 0))} sub={`${paid.length} transactions`} />
        <StatTile label="Refunded (shown)" value={money(refunded.reduce((n, p) => n + p.amount_cents, 0))} sub={`${refunded.length} transactions`} />
        <StatTile label="Pending checkouts" value={String((data ?? []).filter((p) => p.status === "pending").length)} sub="Abandoned or in progress" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {["", "paid", "pending", "refunded", "failed"].map((s) => (
          <Link key={s} href={s ? `/admin/payments?status=${s}` : "/admin/payments"} className={`btn-sm btn ${(searchParams.status ?? "") === s ? "bg-charcoal text-ivory" : "bg-white"}`}>{s || "all"}</Link>
        ))}
      </div>
      <Table head={["Date", "Customer", "Package", "Amount", "Method", "Status", ""]} empty={!data?.length}>
        {data?.map((p) => (
          <tr key={p.id}>
            <Td className="whitespace-nowrap text-charcoal/60">{formatDateTime(p.created_at)}</Td>
            <Td><Link href={`/admin/customers?id=${p.user?.id}`} className="hover:underline">{p.user?.full_name || p.user?.email}</Link></Td>
            <Td>{p.package?.name ?? "—"}</Td>
            <Td className="font-medium">{money(p.amount_cents, p.currency)}</Td>
            <Td>{p.provider}</Td>
            <Td><Badge tone={tone[p.status]}>{p.status}</Badge></Td>
            <Td>{p.status === "paid" && <ConfirmButton action={refundPayment.bind(null, p.id)} label="Refund" confirmText={`Refund ${money(p.amount_cents, p.currency)}? The customer's package will be cancelled.`} />}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
