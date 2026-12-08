import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { PageHero, SectionHeading, unsplash } from "@/components/ui";
import { getContent } from "@/lib/data";

export const metadata: Metadata = {
  title: "About us",
  description: "Our story, philosophy and approach to Pilates — and the studio, equipment and people that make it special.",
};

const unique = [
  { title: "Small by design", text: "Classes are capped so instructors can give hands-on attention to everyone." },
  { title: "Classical roots, modern knowledge", text: "We honour the original method while integrating current movement science." },
  { title: "A real progression path", text: "Clear levels from beginner foundations to advanced repertoire." },
  { title: "Warm, welcoming community", text: "No egos, no mirrors-and-judgement — just supportive people moving well." },
];

export default async function AboutPage() {
  const { about } = await getContent();
  return (
    <>
      <PageHero eyebrow="About us" title="Strength, balance and grace — taught with care" image="https://images.unsplash.com/photo-1761971975962-9cc397e2ba2a" />

      <section className="container-x grid gap-14 py-24 lg:grid-cols-12 lg:py-32">
        <div className="lg:col-span-5">
          <SectionHeading align="left" eyebrow="Our story" title="Where it all began" />
        </div>
        <Reveal className="space-y-6 text-[16px] leading-relaxed text-charcoal/75 lg:col-span-7">
          <p className="font-serif text-2xl leading-snug text-charcoal">{about.story}</p>
          <p>{about.philosophy}</p>
        </Reveal>
      </section>

      <section className="bg-white py-24 lg:py-28">
        <div className="container-x grid gap-6 md:grid-cols-2">
          {[["Our mission", about.mission], ["Our vision", about.vision]].map(([t, text], i) => (
            <Reveal key={t} delay={i * 100} className="h-full">
              <div className="h-full rounded-2xl bg-ivory p-10 lg:p-14">
                <p className="eyebrow">{t}</p>
                <p className="mt-6 font-serif text-2xl leading-snug lg:text-3xl">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="Our approach & methodology" title="How we teach" intro="Every class follows the same principles — so whichever instructor you train with, you'll recognise the care and precision." />
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {about.approach.map((a, i) => (
            <Reveal key={a.title} delay={i * 90}>
              <p className="font-serif text-5xl text-sage">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-4 text-2xl">{a.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{a.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-sage-light/60 py-24 lg:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <Reveal className="relative aspect-[5/4] overflow-hidden rounded-2xl">
            <Image src={unsplash("https://images.unsplash.com/photo-1717500252709-05a73fc4f1da", 1200)} alt="Reformer equipment in the studio" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </Reveal>
          <div>
            <SectionHeading align="left" eyebrow="Facilities & equipment" title="Everything you need to move well" />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {about.facilities.map((f) => (
                <li key={f} className="flex gap-3 text-[15px]"><Check className="mt-1 shrink-0 text-sage-dark" />{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="What makes us unique" title="A studio that feels like yours" />
        <div className="mt-16 grid gap-6 sm:grid-cols-2">
          {unique.map((u, i) => (
            <Reveal key={u.title} delay={(i % 2) * 100}>
              <div className="card p-8">
                <h3 className="text-2xl">{u.title}</h3>
                <p className="mt-3 text-charcoal/70">{u.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-16 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/pricing#intro" className="btn-primary">Book your first session</Link>
          <Link href="/instructors" className="btn-outline">Meet the instructors</Link>
        </div>
      </section>
    </>
  );
}
