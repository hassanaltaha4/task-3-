import Link from "next/link";
import { saveContent } from "@/app/actions/admin";
import { AdminHeader, Flash } from "@/components/admin/ui";
import { SubmitButton } from "@/components/forms";
import { getContent } from "@/lib/data";

export const dynamic = "force-dynamic";

const sections: Record<string, { title: string; intro: string }> = {
  settings: { title: "Studio details", intro: "Name, contact details, opening hours and social links used across the site." },
  hero: { title: "Homepage hero", intro: "The headline, text and image at the top of the homepage." },
  promo: { title: "Promotion banner", intro: "First-session offer or seasonal promotion shown under the hero." },
  about: { title: "About page", intro: "Story, philosophy, mission, vision, approach and facilities." },
  policies: { title: "Booking policies", intro: "Cancellation window (hours) and the policy text shown to customers." },
};

const label = (k: string) => k.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default async function AdminContent({ searchParams }: { searchParams: { key?: string; msg?: string; err?: string } }) {
  const content = (await getContent()) as unknown as Record<string, Record<string, unknown>>;
  const key = searchParams.key && sections[searchParams.key] ? searchParams.key : "settings";
  const value = content[key];
  const bools = Object.entries(value).filter(([, v]) => typeof v === "boolean").map(([k]) => k);

  return (
    <>
      <AdminHeader title="Website content" intro="Edit the text and settings shown on the public website." />
      <Flash searchParams={searchParams} />
      <div className="mb-6 flex flex-wrap gap-2">
        {Object.entries(sections).map(([k, s]) => (
          <Link key={k} href={`/admin/content?key=${k}`} className={`btn-sm btn ${k === key ? "bg-charcoal text-ivory" : "bg-white"}`}>{s.title}</Link>
        ))}
      </div>
      <form action={saveContent.bind(null, key)} className="max-w-3xl space-y-5 rounded-2xl bg-white p-6 sm:p-8">
        <div>
          <h2 className="text-2xl">{sections[key].title}</h2>
          <p className="mt-1 text-sm text-charcoal/60">{sections[key].intro}</p>
        </div>
        <input type="hidden" name="$bools" value={bools.join(",")} />
        {Object.entries(value).map(([field, v]) => {
          const id = `c-${field}`;
          if (typeof v === "boolean")
            return <label key={field} className="flex items-center gap-3 text-sm"><input type="checkbox" name={`b:${field}`} defaultChecked={v} className="h-4 w-4 accent-gold-dark" />{label(field)}</label>;
          if (typeof v === "number")
            return <div key={field}><label htmlFor={id} className="label">{label(field)}</label><input id={id} name={`n:${field}`} type="number" defaultValue={v} className="field" /></div>;
          if (typeof v === "string")
            return (
              <div key={field}>
                <label htmlFor={id} className="label">{label(field)}</label>
                {v.length > 90 ? <textarea id={id} name={`s:${field}`} defaultValue={v} rows={4} className="field" /> : <input id={id} name={`s:${field}`} defaultValue={v} className="field" />}
              </div>
            );
          return (
            <div key={field}>
              <label htmlFor={id} className="label">{label(field)} (JSON)</label>
              <textarea id={id} name={`j:${field}`} defaultValue={JSON.stringify(v, null, 2)} rows={8} className="field font-mono text-xs" />
              <p className="mt-1 text-xs text-charcoal/55">Edit the text inside the quotes; keep the brackets and commas.</p>
            </div>
          );
        })}
        <SubmitButton pendingLabel="Saving…">Save content</SubmitButton>
      </form>
    </>
  );
}
