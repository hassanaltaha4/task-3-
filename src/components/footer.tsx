import Link from "next/link";
import type { SiteContent } from "@/lib/types";
import { NewsletterForm } from "./forms";
import { Facebook, Instagram, Logo, Mail, Phone, Pin } from "./icons";

export function Footer({ content }: { content: SiteContent }) {
  const s = content.settings;
  return (
    <footer className="bg-charcoal text-white/80">
      <div className="container-x grid gap-14 py-20 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/" className="flex items-center gap-3 text-white">
            <Logo className="text-gold" />
            <span className="font-serif text-2xl">{s.studio_name}</span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">{content.hero.subheadline.split(".")[0]}.</p>
          <div className="mt-6 flex gap-3">
            {s.instagram && (
              <a href={s.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="rounded-full border border-white/20 p-2.5 transition hover:border-gold hover:text-gold">
                <Instagram />
              </a>
            )}
            {s.facebook && (
              <a href={s.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="rounded-full border border-white/20 p-2.5 transition hover:border-gold hover:text-gold">
                <Facebook />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="eyebrow !text-gold">Studio</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {[["About", "/about"], ["Classes", "/classes"], ["Instructors", "/instructors"], ["Gallery", "/gallery"], ["FAQ", "/faq"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="link-underline hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="eyebrow !text-gold">Book</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {[["Schedule", "/schedule"], ["Pricing", "/pricing"], ["My account", "/account"], ["Contact", "/contact"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="link-underline hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2 lg:col-span-4">
          <h3 className="eyebrow !text-gold">Visit</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex gap-3"><Pin className="mt-0.5 shrink-0 text-gold" />{s.address}</li>
            <li className="flex gap-3"><Phone className="mt-0.5 shrink-0 text-gold" /><a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-white">{s.phone}</a></li>
            <li className="flex gap-3"><Mail className="mt-0.5 shrink-0 text-gold" /><a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a></li>
          </ul>
          <div className="mt-8">
            <h3 className="eyebrow mb-3 !text-gold">Newsletter</h3>
            <NewsletterForm dark />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.studio_name}. All rights reserved.</p>
          <p>Classes are not a substitute for medical advice. Consult your doctor before starting a new exercise programme.</p>
        </div>
      </div>
    </footer>
  );
}
