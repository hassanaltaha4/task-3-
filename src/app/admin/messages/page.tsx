import { toggleMessageHandled } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminHeader, Badge, Flash } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminMessages({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const supabase = createClient();
  const [{ data: messages }, { data: subs }] = await Promise.all([
    supabase.from("contact_messages").select("*").order("handled").order("created_at", { ascending: false }).limit(200),
    supabase.from("newsletter_subscribers").select("email, created_at").order("created_at", { ascending: false }),
  ]);
  return (
    <>
      <AdminHeader title="Messages & newsletter" intro="Contact form enquiries and newsletter subscribers." />
      <Flash searchParams={searchParams} />
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="space-y-4 xl:col-span-2">
          {messages?.length ? messages.map((m) => (
            <article key={m.id} className={`rounded-2xl bg-white p-6 ${m.handled ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{m.name} <span className="font-normal text-charcoal/60">· {m.subject}</span></p>
                  <p className="text-sm text-charcoal/60">
                    <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a>{m.phone && ` · ${m.phone}`} · {formatDateTime(m.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {m.handled ? <Badge>Handled</Badge> : <Badge tone="warn">New</Badge>}
                  <ConfirmButton action={toggleMessageHandled.bind(null, m.id, !m.handled)} label={m.handled ? "Reopen" : "Mark handled"} className="text-xs font-medium hover:underline" />
                </div>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
            </article>
          )) : <p className="rounded-2xl bg-white p-8 text-charcoal/50">No messages yet.</p>}
        </section>
        <section className="rounded-2xl bg-white p-6 xl:self-start">
          <h2 className="text-xl">Subscribers ({subs?.length ?? 0})</h2>
          {subs?.length ? (
            <>
              <textarea readOnly rows={6} className="field mt-4 font-mono text-xs" value={subs.map((s) => s.email).join(", ")} aria-label="Subscriber emails, comma separated" />
              <p className="mt-2 text-xs text-charcoal/55">Copy into your email marketing tool.</p>
            </>
          ) : <p className="mt-3 text-sm text-charcoal/50">No subscribers yet.</p>}
        </section>
      </div>
    </>
  );
}
