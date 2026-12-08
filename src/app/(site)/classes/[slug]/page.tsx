import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClassCard, ClassMeta } from "@/components/cards";
import { Check } from "@/components/icons";
import { PageHero, unsplash } from "@/components/ui";
import { getClass, getClasses, getInstructor } from "@/lib/data";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getClass(params.slug);
  if (!c) return {};
  return {
    title: c.name,
    description: c.short_description ?? undefined,
    openGraph: { images: c.image_url ? [`${c.image_url}?w=1200&h=630&fit=crop`] : [] },
  };
}

export default async function ClassPage({ params }: Props) {
  const c = await getClass(params.slug);
  if (!c) notFound();
  const [all, instructor] = await Promise.all([getClasses(), c.instructor ? getInstructor(c.instructor.slug) : null]);
  const related = all.filter((x) => x.id !== c.id && x.category === c.category).slice(0, 3);

  return (
    <>
      <PageHero eyebrow={c.level} title={c.name} intro={c.short_description ?? undefined} image={c.image_url ?? ""} />
      <section className="container-x grid gap-14 py-20 lg:grid-cols-3 lg:py-28">
        <div className="lg:col-span-2">
          <h2 className="text-3xl">About this class</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-charcoal/75">{c.description}</p>
          <h3 className="mt-12 text-2xl">Benefits</h3>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {c.benefits.map((b) => (
              <li key={b} className="flex gap-3"><Check className="mt-1 shrink-0 text-sage-dark" />{b}</li>
            ))}
          </ul>
          {instructor && (
            <div className="mt-14 flex flex-col gap-6 rounded-2xl bg-white p-8 sm:flex-row sm:items-center">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-beige">
                <Image src={unsplash(instructor.photo_url, 300)} alt={instructor.name} fill sizes="112px" className="object-cover" />
              </div>
              <div>
                <p className="eyebrow">Your instructor</p>
                <h3 className="mt-2 text-2xl">{instructor.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{instructor.bio}</p>
                <Link href={`/instructors#${instructor.slug}`} className="link-underline mt-3 inline-block text-sm font-medium">Full profile</Link>
              </div>
            </div>
          )}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-8">
            <p className="eyebrow">Class details</p>
            <ClassMeta c={c} className="mt-5 flex-col" />
            <p className="mt-6 text-sm text-charcoal/65">Use any class pack or membership. New here? Start with the introductory package.</p>
            <div className="mt-8 flex flex-col gap-3">
              <Link href={`/schedule?class=${c.slug}`} className="btn-primary">See times & book</Link>
              <Link href="/pricing" className="btn-outline">View pricing</Link>
            </div>
          </div>
        </aside>
      </section>
      {related.length > 0 && (
        <section className="bg-white py-20">
          <div className="container-x">
            <h2 className="text-3xl">You may also enjoy</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r, i) => <ClassCard key={r.id} c={r} index={i} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
