import type { Metadata } from "next";
import { FaqList } from "@/components/faq-list";
import { ContactForm } from "@/components/forms";
import { Facebook, Instagram, Mail, Phone, Pin, WhatsApp } from "@/components/icons";
import { PageHero, SectionHeading } from "@/components/ui";
import { getContent, getFaqs } from "@/lib/data";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch, find the studio, check opening hours or message us on WhatsApp.",
};

export default async function ContactPage() {
  const [{ settings: s }, faqs] = await Promise.all([getContent(), getFaqs()]);
  const wa = s.whatsapp.replace(/[^\d]/g, "");
  return (
    <>
      <PageHero eyebrow="Contact" title="We'd love to hear from you" intro="Questions about classes, private sessions or memberships? Send us a message or drop by the studio." image="https://images.unsplash.com/photo-1540555700478-4be289fbecef" />

      <section className="container-x grid gap-14 py-20 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-7">
          <h2 className="text-3xl sm:text-4xl">Send a message</h2>
          <p className="mb-10 mt-3 text-charcoal/65">We reply within one working day.</p>
          <ContactForm />
        </div>

        <aside className="space-y-8 lg:col-span-5">
          <div className="card space-y-5 p-8">
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="flex gap-4 hover:text-gold-dark"><Phone className="mt-0.5 shrink-0 text-gold" />{s.phone}</a>
            <a href={`mailto:${s.email}`} className="flex gap-4 hover:text-gold-dark"><Mail className="mt-0.5 shrink-0 text-gold" />{s.email}</a>
            <p className="flex gap-4"><Pin className="mt-0.5 shrink-0 text-gold" />{s.address}</p>
            {wa && (
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1da851]">
                <WhatsApp width={20} height={20} /> Chat on WhatsApp
              </a>
            )}
          </div>
          <div className="card p-8">
            <h3 className="eyebrow">Opening hours</h3>
            <dl className="mt-4 space-y-2 text-sm">
              {s.hours.map((h) => (
                <div key={h.days} className="flex justify-between gap-4"><dt className="text-charcoal/65">{h.days}</dt><dd className="font-medium">{h.time}</dd></div>
              ))}
            </dl>
            <div className="mt-6 flex gap-3 border-t border-charcoal/10 pt-6">
              {s.instagram && <a href={s.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="rounded-full border border-charcoal/15 p-2.5 hover:border-gold hover:text-gold-dark"><Instagram /></a>}
              {s.facebook && <a href={s.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="rounded-full border border-charcoal/15 p-2.5 hover:border-gold hover:text-gold-dark"><Facebook /></a>}
            </div>
          </div>
        </aside>
      </section>

      <section className="h-[420px] w-full bg-beige">
        <iframe
          title="Studio location map"
          src={`https://www.google.com/maps?q=${encodeURIComponent(s.map_query || s.address)}&output=embed`}
          className="h-full w-full border-0 grayscale-[40%]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>

      <section className="container-x max-w-4xl py-20 lg:py-28">
        <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />
        <div className="mt-12"><FaqList faqs={faqs} /></div>
      </section>
    </>
  );
}
