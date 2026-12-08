import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteRecord, saveRecord } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminHeader, Badge, Flash, Table, Td } from "@/components/admin/ui";
import { SubmitButton } from "@/components/forms";
import { unsplash } from "@/components/ui";
import { resources, type Field } from "@/lib/admin-resources";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { params: { resource: string }; searchParams: { edit?: string; new?: string; msg?: string; err?: string } };
type Row = Record<string, unknown> & { id: string };

function cell(name: string, value: unknown) {
  if (typeof value === "boolean") return value ? <Badge tone="good">Yes</Badge> : <Badge>No</Badge>;
  if (name === "price_cents" && typeof value === "number") return money(value);
  if (name === "sessions" && value === null) return "Unlimited";
  if (name === "url" && typeof value === "string")
    return <div className="relative h-12 w-16 overflow-hidden rounded bg-beige"><Image src={unsplash(value, 200)} alt="" fill sizes="64px" className="object-cover" /></div>;
  const s = value === null || value === undefined ? "—" : String(value);
  return s.length > 70 ? `${s.slice(0, 70)}…` : s;
}

function FieldInput({ f, value, relations }: { f: Field; value: unknown; relations: Record<string, { id: string; label: string }[]> }) {
  const id = `f-${f.name}`;
  const common = { id, name: f.name, required: f.required && f.type !== "image" };
  let input;
  switch (f.type) {
    case "textarea":
      input = <textarea {...common} rows={5} defaultValue={(value as string) ?? ""} className="field" />;
      break;
    case "list":
      input = <textarea {...common} rows={4} defaultValue={((value as string[]) ?? []).join("\n")} className="field" />;
      break;
    case "number":
      input = <input {...common} type="number" defaultValue={(value as number) ?? ""} className="field" />;
      break;
    case "money":
      input = <input {...common} type="number" step="0.01" min="0" defaultValue={typeof value === "number" ? (value / 100).toFixed(2) : ""} className="field" />;
      break;
    case "bool":
      return (
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name={f.name} defaultChecked={value === undefined ? true : Boolean(value)} className="h-4 w-4 accent-gold-dark" />
          {f.label}
        </label>
      );
    case "select":
      input = (
        <select {...common} defaultValue={(value as string) ?? f.options?.[0]} className="field">
          {f.options?.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
      break;
    case "relation":
      input = (
        <select {...common} defaultValue={(value as string) ?? ""} className="field">
          <option value="">— None —</option>
          {relations[f.name]?.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      );
      break;
    case "image":
      input = (
        <div className="space-y-2">
          {typeof value === "string" && value && (
            <div className="relative h-32 w-48 overflow-hidden rounded-lg bg-beige"><Image src={unsplash(value, 400)} alt="" fill sizes="192px" className="object-cover" /></div>
          )}
          <input {...common} type="url" placeholder="https://…" defaultValue={(value as string) ?? ""} className="field" />
          <input name={`${f.name}__file`} type="file" accept="image/*" className="block text-sm file:mr-3 file:rounded-full file:border-0 file:bg-beige file:px-4 file:py-2 file:text-xs" aria-label={`Upload ${f.label}`} />
          <p className="text-xs text-charcoal/55">Paste an image URL or upload a file (max 8 MB). An upload replaces the URL.</p>
        </div>
      );
      break;
    default:
      input = <input {...common} type="text" defaultValue={(value as string) ?? ""} className="field" />;
  }
  return (
    <div className={f.type === "textarea" || f.type === "list" || f.type === "image" ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="label">{f.label}{f.required ? " *" : ""}</label>
      {input}
      {f.help && <p className="mt-1 text-xs text-charcoal/55">{f.help}</p>}
    </div>
  );
}

export default async function ManageResource({ params, searchParams }: Props) {
  const resource = resources[params.resource];
  if (!resource) notFound();
  const supabase = createClient();
  const { data } = await supabase.from(resource.table).select("*").order(resource.orderBy);
  const rows = (data ?? []) as Row[];

  const relations: Record<string, { id: string; label: string }[]> = {};
  for (const f of resource.fields.filter((x) => x.type === "relation")) {
    const { data: rel } = await supabase.from(f.relation!.table).select(`id, ${f.relation!.label}`).order(f.relation!.label);
    relations[f.name] = ((rel ?? []) as unknown as Record<string, string>[]).map((r) => ({ id: r.id, label: r[f.relation!.label] }));
  }

  const editing = searchParams.edit ? rows.find((r) => r.id === searchParams.edit) : null;
  const showForm = Boolean(editing || searchParams.new);
  const base = `/admin/manage/${params.resource}`;

  return (
    <>
      <AdminHeader
        title={resource.title}
        intro={`${rows.length} ${resource.singular}${rows.length === 1 ? "" : "s"}. Changes appear on the website immediately.`}
        actions={!showForm && <Link href={`${base}?new=1`} className="btn-primary btn-sm">Add {resource.singular}</Link>}
      />
      <Flash searchParams={searchParams} />

      {showForm ? (
        <form action={saveRecord.bind(null, params.resource, editing?.id ?? null)} className="max-w-3xl rounded-2xl bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-2xl">{editing ? `Edit ${resource.singular}` : `New ${resource.singular}`}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {resource.fields.map((f) => <FieldInput key={f.name} f={f} value={editing?.[f.name]} relations={relations} />)}
          </div>
          <div className="mt-8 flex gap-3">
            <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
            <Link href={base} className="btn-outline">Cancel</Link>
          </div>
        </form>
      ) : (
        <Table head={[...resource.columns.map((c) => resource.fields.find((f) => f.name === c)?.label ?? c), ""]} empty={!rows.length}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-ivory/60">
              {resource.columns.map((c) => <Td key={c}>{cell(c, r[c])}</Td>)}
              <Td className="whitespace-nowrap text-right">
                <Link href={`${base}?edit=${r.id}`} className="mr-4 text-xs font-medium hover:underline">Edit</Link>
                <ConfirmButton action={deleteRecord.bind(null, params.resource, r.id)} label="Delete" confirmText={`Delete this ${resource.singular}? This cannot be undone.`} />
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
