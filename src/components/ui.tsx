import Image from "next/image";
import type { ReactNode } from "react";
import { Reveal } from "./reveal";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "center",
  className = "",
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <Reveal className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
      <h2 className="text-[2.1rem] leading-[1.15] sm:text-5xl">{title}</h2>
      {intro && <p className="mt-5 text-[15px] leading-relaxed text-charcoal/70 sm:text-base">{intro}</p>}
    </Reveal>
  );
}

export function PageHero({ eyebrow, title, intro, image }: { eyebrow: string; title: string; intro?: string; image: string }) {
  return (
    <section className="relative flex min-h-[52vh] items-end overflow-hidden bg-charcoal pb-16 pt-40 sm:min-h-[58vh] sm:pb-20">
      <Image src={unsplash(image, 2000)} alt="" fill priority sizes="100vw" className="object-cover opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/30 to-charcoal/20" />
      <div className="container-x relative text-white">
        <p className="eyebrow mb-4 !text-beige animate-fade-up">{eyebrow}</p>
        <h1 className="max-w-3xl text-[2.6rem] leading-[1.08] animate-fade-up sm:text-6xl">{title}</h1>
        {intro && <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/80 animate-fade-up sm:text-base">{intro}</p>}
      </div>
    </section>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const styles = {
    info: "border-gold/30 bg-gold/10 text-charcoal",
    success: "border-sage-dark/30 bg-sage-light text-charcoal",
    error: "border-red-300 bg-red-50 text-red-900",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${styles}`}>
      {children}
    </div>
  );
}

export function unsplash(url: string | null | undefined, w = 1200) {
  if (!url) return "/placeholder.svg";
  return url.includes("images.unsplash.com") ? `${url}?w=${w}&q=75&auto=format&fit=crop` : url;
}
