import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClassMeta } from "@/components/cards";
import { Check } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { PageHero, unsplash } from "@/components/ui";
import { getClasses } from "@/lib/data";

export const metadata: Metadata = {
  title: "Classes & programs",
  description: "Reformer, mat, private, semi-private, beginner, advanced, pre/postnatal and mobility Pilates classes for every level.",
};

export default async function ClassesPage() {
  const classes = await getClasses();
  return (
    <>
      <PageHero eyebrow="Classes & programs" title="A class for every body and every goal" intro="Small groups, expert instruction and a clear path to progress — whether it's your first session or your five-hundredth." image="https://images.unsplash.com/photo-1747240549807-fc3962949818" />

      <nav aria-label="Class list" className="sticky top-[76px] z-20 border-b border-charcoal/10 bg-ivory/95 backdrop-blur">
        <ul className="container-x flex gap-6 overflow-x-auto py-4 text-[12px] font-medium uppercase tracking-[0.12em] [scrollbar-width:none]">
          {classes.map((c) => (
            <li key={c.id} className="shrink-0"><a href={`#${c.slug}`} className="text-charcoal/60 hover:text-charcoal">{c.name}</a></li>
          ))}
        </ul>
      </nav>

      <div className="container-x divide-y divide-charcoal/10">
        {classes.map((c, i) => (
          <section key={c.id} id={c.slug} className="grid scroll-mt-36 items-center gap-10 py-20 lg:grid-cols-2 lg:gap-20">
            <Reveal className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-beige ${i % 2 ? "lg:order-2" : ""}`}>
              <Image src={unsplash(c.image_url, 1100)} alt={c.name} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            </Reveal>
            <Reveal delay={100}>
              <p className="eyebrow">{c.category === "private" ? "Personal training" : c.category === "specialty" ? "Specialty" : "Group class"}</p>
              <h2 className="mt-3 text-4xl">{c.name}</h2>
              <ClassMeta c={c} className="mt-5" />
              <p className="mt-6 leading-relaxed text-charcoal/75">{c.description}</p>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {c.benefits.map((b) => (
                  <li key={b} className="flex gap-2 text-sm"><Check className="mt-0.5 shrink-0 text-sage-dark" />{b}</li>
                ))}
              </ul>
              {c.instructor && (
                <div className="mt-8 flex items-center gap-3">
                  <div className="relative h-11 w-11 overflow-hidden rounded-full bg-beige">
                    <Image src={unsplash(c.instructor.photo_url, 120)} alt="" fill sizes="44px" className="object-cover" />
                  </div>
                  <p className="text-sm">
                    <span className="block text-charcoal/55">Lead instructor</span>
                    <Link href={`/instructors#${c.instructor.slug}`} className="font-medium hover:text-gold-dark">{c.instructor.name}</Link>
                  </p>
                </div>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/schedule?class=${c.slug}`} className="btn-primary">Book this class</Link>
                <Link href={`/classes/${c.slug}`} className="btn-outline">Details</Link>
              </div>
            </Reveal>
          </section>
        ))}
      </div>
    </>
  );
}
