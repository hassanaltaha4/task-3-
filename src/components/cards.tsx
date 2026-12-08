import Image from "next/image";
import Link from "next/link";
import { startCheckout } from "@/app/actions/checkout";
import { money } from "@/lib/time";
import type { ClassItem, Instructor, Package, Testimonial } from "@/lib/types";
import { SubmitButton } from "./forms";
import { ArrowRight, Check, Clock, Level, Star, Users } from "./icons";
import { Reveal } from "./reveal";
import { unsplash } from "./ui";

export function ClassMeta({ c, className = "" }: { c: ClassItem; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-charcoal/70 ${className}`}>
      <li className="flex items-center gap-1.5"><Clock className="text-gold" />{c.duration_min} min</li>
      <li className="flex items-center gap-1.5"><Level className="text-gold" />{c.level}</li>
      <li className="flex items-center gap-1.5"><Users className="text-gold" />{c.max_participants === 1 ? "1-to-1" : `Max ${c.max_participants}`}</li>
    </ul>
  );
}

export function ClassCard({ c, index = 0 }: { c: ClassItem; index?: number }) {
  return (
    <Reveal delay={(index % 3) * 90}>
      <Link href={`/classes/${c.slug}`} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-beige">
          <Image
            src={unsplash(c.image_url, 900)}
            alt={c.name}
            fill
            sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
            className="object-cover transition duration-[1.2s] ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
          <span className="chip absolute left-4 top-4 bg-white/90">{c.level}</span>
          <div className="absolute inset-x-0 bottom-0 p-6 text-white">
            <h3 className="text-2xl">{c.name}</h3>
            <p className="mt-2 line-clamp-2 text-sm text-white/80">{c.short_description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-beige">
              Discover <ArrowRight className="transition group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}

export function InstructorCard({ i, index = 0, compact = false }: { i: Instructor; index?: number; compact?: boolean }) {
  return (
    <Reveal delay={(index % 4) * 90}>
      <Link href={`/instructors#${i.slug}`} className="group block text-center">
        <div className="relative mx-auto aspect-[3/4] overflow-hidden rounded-[999px_999px_24px_24px] bg-beige">
          <Image
            src={unsplash(i.photo_url, 700)}
            alt={`Portrait of ${i.name}`}
            fill
            sizes="(min-width:1024px) 25vw, 50vw"
            className="object-cover grayscale-[25%] transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
          />
        </div>
        <h3 className="mt-5 text-xl">{i.name}</h3>
        <p className="mt-1 text-[12px] uppercase tracking-[0.14em] text-gold-dark">{i.title}</p>
        {!compact && i.years_experience && <p className="mt-2 text-sm text-charcoal/60">{i.years_experience} years teaching</p>}
      </Link>
    </Reveal>
  );
}

export function PricingCard({ p, index = 0 }: { p: Package; index?: number }) {
  const featured = p.is_featured;
  return (
    <Reveal delay={(index % 3) * 90} className="h-full">
      <div
        id={p.kind === "intro" ? "intro" : undefined}
        className={`relative flex h-full scroll-mt-28 flex-col rounded-2xl p-8 transition duration-500 hover:-translate-y-1 ${
          featured ? "bg-charcoal text-ivory shadow-xl" : "card"
        }`}
      >
        {featured && <span className="chip absolute -top-3 left-8 bg-gold text-white">Best for beginners</span>}
        <h3 className="text-2xl">{p.name}</h3>
        <p className={`mt-2 min-h-[2.5rem] text-sm ${featured ? "text-ivory/70" : "text-charcoal/65"}`}>{p.description}</p>
        <p className="mt-6 flex items-baseline gap-2">
          <span className="font-serif text-5xl">{money(p.price_cents, p.currency)}</span>
          {(p.kind === "monthly" || p.kind === "unlimited") && <span className="text-sm opacity-70">/ month</span>}
        </p>
        <dl className={`mt-6 grid grid-cols-2 gap-3 border-y py-4 text-sm ${featured ? "border-white/15" : "border-charcoal/10"}`}>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.14em] opacity-60">Sessions</dt>
            <dd className="mt-1 font-medium">{p.sessions ?? "Unlimited"}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.14em] opacity-60">Valid for</dt>
            <dd className="mt-1 font-medium">{p.validity_days} days</dd>
          </div>
        </dl>
        <ul className="mt-6 flex-1 space-y-3 text-sm">
          {p.benefits.map((b) => (
            <li key={b} className="flex gap-3">
              <Check className={`mt-0.5 shrink-0 ${featured ? "text-gold" : "text-sage-dark"}`} />
              {b}
            </li>
          ))}
        </ul>
        <form action={startCheckout} className="mt-8">
          <input type="hidden" name="packageId" value={p.id} />
          <SubmitButton className={`${featured ? "btn-gold" : "btn-primary"} w-full`} pendingLabel="Redirecting…">
            {p.kind === "intro" ? "Start here" : "Buy now"}
          </SubmitButton>
        </form>
      </div>
    </Reveal>
  );
}

export function Testimonials({ items }: { items: Testimonial[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((t, idx) => (
        <Reveal key={t.id} delay={idx * 100} className="h-full">
          <figure className="card flex h-full flex-col p-8">
            <div className="flex gap-1 text-gold" aria-label={`${t.rating} out of 5 stars`}>
              {Array.from({ length: t.rating }).map((_, i) => <Star key={i} />)}
            </div>
            <blockquote className="mt-5 flex-1 font-serif text-lg leading-relaxed">“{t.quote}”</blockquote>
            <figcaption className="mt-6 text-sm">
              <span className="font-medium">{t.name}</span>
              {t.detail && <span className="block text-charcoal/55">{t.detail}</span>}
            </figcaption>
          </figure>
        </Reveal>
      ))}
    </div>
  );
}
