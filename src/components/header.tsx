"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Close, Logo, Menu } from "./icons";

const links = [
  { href: "/about", label: "About" },
  { href: "/classes", label: "Classes" },
  { href: "/instructors", label: "Instructors" },
  { href: "/schedule", label: "Schedule" },
  { href: "/pricing", label: "Pricing" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
];

export function Header({ studioName, account }: { studioName: string; account: { href: string; label: string } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Pages with a dark image hero get a transparent header until scrolled.
  const overHero = !/^\/(account|admin|login|signup|forgot)/.test(pathname);
  const solid = scrolled || open || !overHero;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
        solid ? "bg-ivory/95 text-charcoal shadow-[0_1px_0_rgba(41,41,41,0.06)] backdrop-blur" : "bg-transparent text-white"
      }`}
    >
      <nav className="container-x flex h-[76px] items-center justify-between" aria-label="Main">
        <Link href="/" className="flex items-center gap-3" aria-label={`${studioName} — home`}>
          <Logo className={solid ? "text-gold-dark" : "text-white"} />
          <span className="font-serif text-xl tracking-wide sm:text-[22px]">{studioName}</span>
        </Link>

        <ul className="hidden items-center gap-7 xl:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`link-underline text-[12px] font-medium uppercase tracking-[0.16em] ${pathname.startsWith(l.href) ? "after:w-full" : ""}`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-5 xl:flex">
          <Link href={account?.href ?? "/login"} className="link-underline text-[12px] font-medium uppercase tracking-[0.16em]">
            {account?.label ?? "Sign in"}
          </Link>
          <Link href="/schedule" className={`btn btn-sm ${solid ? "bg-charcoal text-ivory hover:bg-gold-dark" : "bg-white text-charcoal hover:bg-beige"}`}>
            Book now
          </Link>
        </div>

        <button
          type="button"
          className="-mr-2 p-2 xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <Close /> : <Menu />}
        </button>
      </nav>
    </header>

      {/* Outside <header>: its backdrop-filter would otherwise trap this fixed panel. */}
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 bottom-0 top-[76px] z-40 overflow-y-auto bg-ivory pb-10 text-charcoal transition-all duration-500 xl:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <ul className="container-x flex flex-col gap-1 pt-6">
          {[{ href: "/", label: "Home" }, ...links].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="block border-b border-charcoal/10 py-4 font-serif text-2xl">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="container-x mt-8 flex flex-col gap-3">
          <Link href="/schedule" className="btn-primary">Book a class</Link>
          <Link href={account?.href ?? "/login"} className="btn-outline">{account?.label ?? "Sign in"}</Link>
        </div>
      </div>
    </>
  );
}
