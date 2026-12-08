import type { Metadata } from "next";
import Link from "next/link";
import { FaqList, faqJsonLd } from "@/components/faq-list";
import { PageHero } from "@/components/ui";
import { getFaqs } from "@/lib/data";

export const metadata: Metadata = {
  title: "FAQ",
  description: "What is Pilates, what to wear, session length, booking, cancellations and the difference between Mat and Reformer Pilates.",
};

export default async function FaqPage() {
  const faqs = await getFaqs();
  return (
    <>
      <PageHero eyebrow="FAQ" title="Everything you need to know" image="https://images.unsplash.com/photo-1506126613408-eca07ce68773" />
      <section className="container-x max-w-4xl py-20 lg:py-28">
        <FaqList faqs={faqs} />
        <div className="mt-16 rounded-2xl bg-sage-light/70 p-10 text-center">
          <h2 className="text-3xl">Still have a question?</h2>
          <p className="mt-3 text-charcoal/70">Our team is happy to help you find the right class.</p>
          <Link href="/contact" className="btn-primary mt-8">Contact us</Link>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs)).replace(/</g, "\\u003c") }} />
    </>
  );
}
