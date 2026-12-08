import Image from "next/image";
import Link from "next/link";
import { ClassCard, InstructorCard, PricingCard, Testimonials } from "@/components/cards";
import { Gallery } from "@/components/gallery";
import { ArrowRight, Instagram, Mail, Phone, Pin } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { SectionHeading, unsplash } from "@/components/ui";
import { getClasses, getContent, getGallery, getInstructors, getPackages, getTestimonials } from "@/lib/data";

const reasons = [
  { n: "01", title: "Expert instructors", text: "Comprehensively trained teachers who cue with precision and care." },
  { n: "02", title: "Small classes", text: "Limited spaces so you're seen, corrected and progressed every session." },
  { n: "03", title: "Premium equipment", text: "A fully equipped reformer studio, plus Cadillac, chair and barrels." },
  { n: "04", title: "For every body", text: "From first-timers to athletes, pre- and postnatal to rehabilitation." },
];

export default async function HomePage() {
  const [content, classes, instructors, packages, testimonials, gallery] = await Promise.all([
    getContent(),
    getClasses(),
    getInstructors(),
    getPackages(),
    getTestimonials(),
    getGallery(),
  ]);
  const { hero, promo, about, settings } = content;
  const previewPackages = ["intro", "ten-pack", "unlimited"]
    .map((slug) => packages.find((p) => p.slug === slug))
    .filter(Boolean)
    .concat(packages)
    .filter((p, i, arr) => arr.indexOf(p) === i)
    .slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-charcoal">
        <Image src={unsplash(hero.image, 2400)} alt="Pilates studio" fill priority sizes="100vw" className="object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/75 via-charcoal/35 to-transparent" />
        <div className="container-x relative pt-24 text-white">
          <p className="eyebrow mb-6 !text-beige animate-fade-up">{hero.eyebrow}</p>
          <h1 className="max-w-3xl text-[2.9rem] leading-[1.04] animate-fade-up [animation-delay:120ms] sm:text-7xl lg:text-[5.4rem]">
            {hero.headline}
          </h1>
          <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-white/85 animate-fade-up [animation-delay:240ms] sm:text-lg">
            {hero.subheadline}
          </p>
          <div className="mt-10 flex flex-col gap-3 animate-fade-up [animation-delay:360ms] sm:flex-row">
            <Link href="/pricing#intro" className="btn-gold">Book your first session</Link>
            <Link href="/classes" className="btn-light">Explore our classes</Link>
          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-widest2 text-white/60 sm:flex">
          Scroll
          <span className="h-10 w-px bg-white/40" />
        </div>
      </section>

      {/* Promo strip */}
      {promo.enabled && (
        <section className="bg-sage text-charcoal">
          <div className="container-x flex flex-col items-center justify-between gap-4 py-5 text-center sm:flex-row sm:text-left">
            <p className="text-sm sm:text-[15px]">
              <span className="font-serif text-lg italic">{promo.title}</span>
              <span className="mx-3 hidden sm:inline">—</span>
              <span className="block sm:inline">{promo.text}</span>
            </p>
            <Link href={promo.href} className="btn-sm btn shrink-0 bg-charcoal text-ivory hover:bg-white hover:text-charcoal">
              {promo.cta}
            </Link>
          </div>
        </section>
      )}

      {/* Intro */}
      <section className="container-x grid items-center gap-14 py-24 lg:grid-cols-2 lg:gap-20 lg:py-32">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[200px_200px_24px_24px]">
            <Image src={unsplash("https://images.unsplash.com/photo-1783841193384-4269c68aa050", 1100)} alt="Inside the studio" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="absolute -bottom-8 -right-2 hidden w-48 rounded-2xl bg-white p-6 shadow-xl sm:block lg:-right-10">
            <p className="font-serif text-4xl text-gold-dark">{classes.length}+</p>
            <p className="mt-1 text-sm text-charcoal/70">class formats for every level</p>
          </div>
        </Reveal>
        <div>
          <SectionHeading align="left" eyebrow="Welcome to the studio" title={<>A sanctuary for <em className="text-gold-dark">mindful</em> movement</>} intro={about.story} />
          <Reveal className="mt-6">
            <p className="text-[15px] leading-relaxed text-charcoal/70">{about.philosophy}</p>
            <Link href="/about" className="mt-8 inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.16em] text-charcoal hover:text-gold-dark">
              Our story <ArrowRight />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Programs */}
      <section className="bg-white py-24 lg:py-32">
        <div className="container-x">
          <div className="flex flex-col items-end justify-between gap-8 md:flex-row">
            <SectionHeading align="left" eyebrow="Featured programs" title="Find the class that moves you" intro="From the signature reformer flow to restorative mobility, each class is taught in small groups by experienced instructors." />
            <Link href="/classes" className="btn-outline shrink-0">All classes</Link>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classes.slice(0, 3).map((c, i) => <ClassCard key={c.id} c={c} index={i} />)}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-sage-light/60 py-24 lg:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Why choose us" title="Considered in every detail" />
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl bg-charcoal/10 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map((r, i) => (
              <Reveal key={r.n} delay={i * 90} className="h-full">
                <div className="h-full bg-ivory p-8 lg:p-10">
                  <p className="font-serif text-3xl text-gold">{r.n}</p>
                  <h3 className="mt-6 text-2xl">{r.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{r.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Instructors */}
      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="Meet the team" title="Guided by experts" intro="Our instructors bring years of training and a genuine love of teaching to every class." />
        <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
          {instructors.slice(0, 4).map((i, idx) => <InstructorCard key={i.id} i={i} index={idx} />)}
        </div>
        <div className="mt-14 text-center">
          <Link href="/instructors" className="btn-outline">Meet all instructors</Link>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="bg-beige/50 py-24 lg:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Memberships" title="Invest in how you feel" intro="Flexible class packs, monthly memberships and private training. Start with our introductory offer." />
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {previewPackages.map((p, i) => <PricingCard key={p!.id} p={p!} index={i} />)}
          </div>
          <div className="mt-12 text-center">
            <Link href="/pricing" className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.16em] hover:text-gold-dark">
              View all packages <ArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="Kind words" title="Loved by our community" />
        <div className="mt-16"><Testimonials items={testimonials} /></div>
        {settings.google_reviews_url && (
          <p className="mt-10 text-center">
            <a href={settings.google_reviews_url} target="_blank" rel="noopener noreferrer" className="link-underline text-sm font-medium">
              Read our reviews on Google
            </a>
          </p>
        )}
      </section>

      {/* Gallery */}
      <section className="bg-white py-24 lg:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="The studio" title="A space to slow down" />
          <div className="mt-14"><Gallery images={gallery} filters={false} limit={6} /></div>
          <div className="mt-10 text-center"><Link href="/gallery" className="btn-outline">View gallery</Link></div>
        </div>
      </section>

      {/* Instagram */}
      <section className="py-24 lg:py-28">
        <div className="container-x text-center">
          <Instagram className="mx-auto text-gold" width={28} height={28} />
          <h2 className="mt-4 text-3xl sm:text-4xl">Follow along {settings.instagram_handle}</h2>
          <p className="mt-3 text-charcoal/65">Studio moments, movement tips and class updates.</p>
        </div>
        <div className="mt-12 grid grid-cols-3 gap-1 sm:grid-cols-6">
          {gallery.slice(0, 6).map((g) => (
            <a key={g.id} href={settings.instagram} target="_blank" rel="noopener noreferrer" className="group relative aspect-square overflow-hidden" aria-label="View on Instagram">
              <Image src={unsplash(g.url, 500)} alt={g.alt} fill sizes="(min-width:640px) 17vw, 33vw" className="object-cover transition duration-700 group-hover:scale-110" />
              <span className="absolute inset-0 grid place-items-center bg-charcoal/0 text-white opacity-0 transition group-hover:bg-charcoal/40 group-hover:opacity-100">
                <Instagram />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="bg-charcoal text-ivory">
        <div className="container-x grid gap-12 py-24 lg:grid-cols-2 lg:py-28">
          <Reveal>
            <p className="eyebrow !text-gold">Begin today</p>
            <h2 className="mt-4 text-4xl leading-tight sm:text-5xl">Your first step towards a stronger, calmer you.</h2>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/pricing#intro" className="btn-gold">Book your first session</Link>
              <Link href="/contact" className="btn-light">Get in touch</Link>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <ul className="space-y-5 text-ivory/80">
              <li className="flex gap-4"><Pin className="mt-1 shrink-0 text-gold" />{settings.address}</li>
              <li className="flex gap-4"><Phone className="mt-1 shrink-0 text-gold" />{settings.phone}</li>
              <li className="flex gap-4"><Mail className="mt-1 shrink-0 text-gold" />{settings.email}</li>
            </ul>
            <dl className="mt-8 grid gap-2 border-t border-white/10 pt-8 text-sm">
              {settings.hours.map((h) => (
                <div key={h.days} className="flex justify-between gap-4">
                  <dt className="text-ivory/60">{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>
    </>
  );
}
