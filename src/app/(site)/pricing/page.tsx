import type { Metadata } from "next";
import { PricingCard } from "@/components/cards";
import { FaqList } from "@/components/faq-list";
import { Notice, PageHero, SectionHeading } from "@/components/ui";
import { getContent, getFaqs, getPackages } from "@/lib/data";

export const metadata: Metadata = {
  title: "Memberships & pricing",
  description: "Single sessions, class packs, monthly and unlimited memberships, and private Pilates training packages.",
};

const notices: Record<string, { tone: "info" | "error"; text: string }> = {
  demo: { tone: "info", text: "This is a demo: online payments activate once Supabase and Stripe are connected (see the README)." },
  payments: { tone: "info", text: "Online payments are not configured yet. Please contact the studio to purchase a package." },
  cancelled: { tone: "info", text: "Checkout was cancelled — you have not been charged." },
  "intro-used": { tone: "error", text: "The introductory package is for new clients and has already been used on your account." },
  missing: { tone: "error", text: "That package is no longer available." },
  error: { tone: "error", text: "Something went wrong starting checkout. Please try again." },
};

export default async function PricingPage({ searchParams }: { searchParams: { notice?: string } }) {
  const [packages, faqs, content] = await Promise.all([getPackages(), getFaqs(), getContent()]);
  const notice = searchParams.notice ? notices[searchParams.notice] : null;
  const groups = [
    { title: "Get started", kinds: ["intro", "single"] },
    { title: "Class packs & memberships", kinds: ["pack", "monthly", "unlimited"] },
    { title: "Private training", kinds: ["private"] },
  ];
  return (
    <>
      <PageHero eyebrow="Memberships & pricing" title="Flexible ways to practise" intro="Choose a class pack, a monthly rhythm or one-to-one training. All group packages can be used across any group class." image="https://images.unsplash.com/photo-1747240031720-dced770be260" />
      <div className="container-x py-20 lg:py-28">
        {notice && <div className="mb-12"><Notice tone={notice.tone}>{notice.text}</Notice></div>}
        {groups.map((g) => {
          const list = packages.filter((p) => g.kinds.includes(p.kind));
          if (!list.length) return null;
          return (
            <section key={g.title} className="mb-20 last:mb-0">
              <h2 className="mb-10 text-3xl sm:text-4xl">{g.title}</h2>
              <div className="grid gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3">
                {list.map((p, i) => <PricingCard key={p.id} p={p} index={i} />)}
              </div>
            </section>
          );
        })}
        <p className="mt-10 text-center text-sm text-charcoal/60">
          Secure payment by card via Stripe. We never store your card details. {content.policies.cancellation}
        </p>
      </div>
      <section className="bg-white py-20 lg:py-28">
        <div className="container-x max-w-4xl">
          <SectionHeading eyebrow="Good to know" title="Questions about booking" />
          <div className="mt-12">
            <FaqList faqs={faqs.filter((f) => /book|cancel|beginner|experience/i.test(f.question))} />
          </div>
        </div>
      </section>
    </>
  );
}
