import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { PageHero, unsplash } from "@/components/ui";
import { getClasses, getInstructors } from "@/lib/data";

export const metadata: Metadata = {
  title: "Our instructors",
  description: "Meet our experienced, comprehensively trained Pilates instructors — their backgrounds, specialisations and teaching philosophy.",
};

export default async function InstructorsPage() {
  const [instructors, classes] = await Promise.all([getInstructors(), getClasses()]);
  return (
    <>
      <PageHero eyebrow="Our instructors" title="Passionate teachers, precise guidance" intro="Every instructor is comprehensively trained and continues to learn — so you always receive thoughtful, expert teaching." image="https://images.unsplash.com/photo-1747239891485-0f98c4ee9c76" />
      <div className="container-x py-12 lg:py-20">
        {instructors.map((i, idx) => {
          const teaches = classes.filter((c) => c.instructor_id === i.id);
          return (
            <section key={i.id} id={i.slug} className="grid scroll-mt-28 gap-10 border-b border-charcoal/10 py-16 last:border-0 lg:grid-cols-12 lg:gap-16">
              <Reveal className={`lg:col-span-5 ${idx % 2 ? "lg:order-2" : ""}`}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[999px_999px_24px_24px] bg-beige">
                  <Image src={unsplash(i.photo_url, 900)} alt={`Portrait of ${i.name}`} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                </div>
              </Reveal>
              <Reveal delay={100} className="lg:col-span-7 lg:self-center">
                <p className="eyebrow">{i.title}</p>
                <h2 className="mt-3 text-4xl sm:text-5xl">{i.name}</h2>
                {i.philosophy && <p className="mt-6 border-l-2 border-gold pl-5 font-serif text-xl italic leading-snug text-charcoal/85">“{i.philosophy}”</p>}
                <p className="mt-6 leading-relaxed text-charcoal/75">{i.bio}</p>
                <dl className="mt-8 grid gap-6 sm:grid-cols-3">
                  <div>
                    <dt className="label">Experience</dt>
                    <dd className="font-serif text-3xl">{i.years_experience ?? "—"}<span className="ml-1 font-sans text-sm text-charcoal/60">years</span></dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="label">Specialisations</dt>
                    <dd className="mt-2 flex flex-wrap gap-2">{i.specializations.map((s) => <span key={s} className="chip">{s}</span>)}</dd>
                  </div>
                  <div className="sm:col-span-3">
                    <dt className="label">Certifications & qualifications</dt>
                    <dd>
                      <ul className="mt-2 space-y-1 text-sm text-charcoal/75">{i.certifications.map((c) => <li key={c}>· {c}</li>)}</ul>
                    </dd>
                  </div>
                </dl>
                {teaches.length > 0 && (
                  <p className="mt-8 text-sm text-charcoal/70">
                    Leads:{" "}
                    {teaches.map((c, n) => (
                      <span key={c.id}>
                        <Link href={`/classes/${c.slug}`} className="link-underline font-medium text-charcoal">{c.name}</Link>
                        {n < teaches.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </p>
                )}
                <Link href="/schedule" className="btn-outline mt-8">Book with {i.name.split(" ")[0]}</Link>
              </Reveal>
            </section>
          );
        })}
      </div>
    </>
  );
}
