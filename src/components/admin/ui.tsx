import type { ReactNode } from "react";
import { Notice } from "../ui";

export function Flash({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  if (searchParams.err) return <div className="mb-6"><Notice tone="error">{searchParams.err}</Notice></div>;
  if (searchParams.msg) return <div className="mb-6"><Notice tone="success">{searchParams.msg}</Notice></div>;
  return null;
}

export function AdminHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-sm text-charcoal/60">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-charcoal/10 text-[11px] uppercase tracking-[0.12em] text-charcoal/55">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-5 py-4 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-charcoal/5">
          {empty ? <tr><td colSpan={head.length} className="px-5 py-10 text-center text-charcoal/50">Nothing here yet.</td></tr> : children}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-5 py-3.5 align-middle ${className}`}>{children}</td>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const t = { neutral: "bg-beige/70 text-charcoal/75", good: "bg-sage-light text-[#3f4d38]", warn: "bg-gold/15 text-gold-dark", bad: "bg-red-50 text-red-800" }[tone];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] ${t}`}>{children}</span>;
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-6">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal/55">{label}</p>
      <p className="mt-3 font-serif text-4xl">{value}</p>
      {sub && <p className="mt-1 text-xs text-charcoal/55">{sub}</p>}
    </div>
  );
}

/**
 * Single-series vertical bar chart: one hue, thin rounded bars anchored to the
 * baseline, 2px gaps, hover tooltip per bar, recessive gridline and a hidden
 * data table for screen readers.
 */
export function BarChart({ title, data, format = (n) => String(n) }: { title: string; data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <figure className="rounded-2xl bg-white p-6">
      <figcaption className="text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal/55">{title}</figcaption>
      <div className="relative mt-6 h-48" aria-hidden>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-charcoal/10" />
        <span className="absolute -top-2 right-0 bg-white pl-1 text-[10px] text-charcoal/45">{format(max)}</span>
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-charcoal/20">
          {data.map((d) => (
            <div key={d.label} className="group relative flex h-full flex-1 items-end justify-center">
              <div className="w-full max-w-[28px] rounded-t-[4px] bg-sage-dark transition group-hover:bg-charcoal" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }} />
              <div className="pointer-events-none absolute bottom-full mb-1 hidden whitespace-nowrap rounded-md bg-charcoal px-2 py-1 text-[11px] text-white group-hover:block">
                {d.label}: {format(d.value)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] text-center text-[10px] text-charcoal/50" aria-hidden>
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 truncate">{data.length > 8 && i % 2 ? "" : d.label}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

/** Horizontal ranked bars with direct value labels (top classes, occupancy). */
export function RankList({ title, data, format = (n) => String(n), max }: { title: string; data: { label: string; value: number }[]; format?: (n: number) => string; max?: number }) {
  const top = max ?? Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="rounded-2xl bg-white p-6">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal/55">{title}</p>
      <ul className="mt-5 space-y-4">
        {data.length ? data.map((d) => (
          <li key={d.label}>
            <div className="flex justify-between text-sm"><span>{d.label}</span><span className="font-medium">{format(d.value)}</span></div>
            <div className="mt-1.5 h-1.5 rounded-full bg-beige/60"><div className="h-full rounded-full bg-sage-dark" style={{ width: `${(d.value / top) * 100}%` }} /></div>
          </li>
        )) : <li className="text-sm text-charcoal/50">No data yet.</li>}
      </ul>
    </div>
  );
}
