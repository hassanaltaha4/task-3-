import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getCurrentUser } from "@/lib/auth";
import { getContent } from "@/lib/data";
import { env } from "@/lib/env";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [content, current] = await Promise.all([getContent(), getCurrentUser()]);
  const s = content.settings;
  const account = current
    ? current.profile?.role === "admin"
      ? { href: "/admin", label: "Dashboard" }
      : { href: "/account", label: "My account" }
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: s.studio_name,
    description: content.hero.subheadline,
    url: env.siteUrl,
    telephone: s.phone,
    email: s.email,
    address: s.address,
    image: `${content.hero.image}?w=1200`,
    sameAs: [s.instagram, s.facebook].filter(Boolean),
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header studioName={s.studio_name} account={account} />
      <main id="main">{children}</main>
      <Footer content={content} />
      <WhatsAppButton number={s.whatsapp} studioName={s.studio_name} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
