import type { Faq } from "@/lib/types";
import { Plus } from "./icons";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-charcoal/10 border-y border-charcoal/10">
      {faqs.map((f) => (
        <details key={f.id} className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-serif text-xl [&::-webkit-details-marker]:hidden">
            {f.question}
            <Plus className="shrink-0 text-gold transition duration-300 group-open:rotate-45" />
          </summary>
          <p className="max-w-3xl pb-6 text-[15px] leading-relaxed text-charcoal/70">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
}
