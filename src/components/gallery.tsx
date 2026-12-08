"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { GalleryImage } from "@/lib/types";
import { ChevronLeft, ChevronRight, Close } from "./icons";
import { unsplash } from "./ui";

const labels: Record<string, string> = {
  studio: "Studio",
  equipment: "Equipment",
  group: "Group sessions",
  private: "Private sessions",
  instructors: "Instructors",
  atmosphere: "Atmosphere",
};

export function Gallery({ images, filters = true, limit }: { images: GalleryImage[]; filters?: boolean; limit?: number }) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<number | null>(null);

  const categories = useMemo(() => Array.from(new Set(images.map((i) => i.category))), [images]);
  const shown = useMemo(() => {
    const list = filter === "all" ? images : images.filter((i) => i.category === filter);
    return limit ? list.slice(0, limit) : list;
  }, [images, filter, limit]);

  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + shown.length) % shown.length)), [shown.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, step]);

  return (
    <>
      {filters && (
        <div className="mb-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter gallery">
          {["all", ...categories].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={`rounded-full px-5 py-2 text-[12px] font-medium uppercase tracking-[0.12em] transition ${
                filter === c ? "bg-charcoal text-ivory" : "bg-white text-charcoal/70 hover:bg-beige"
              }`}
            >
              {c === "all" ? "All" : labels[c] ?? c}
            </button>
          ))}
        </div>
      )}

      <div className="columns-2 gap-3 sm:gap-4 lg:columns-3">
        {shown.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setOpen(i)}
            className="group relative mb-3 block w-full overflow-hidden rounded-xl bg-beige sm:mb-4"
            aria-label={`Open image: ${img.alt}`}
          >
            <Image
              src={unsplash(img.url, 900)}
              alt={img.alt}
              width={900}
              height={i % 3 === 0 ? 1200 : i % 3 === 1 ? 700 : 950}
              sizes="(min-width:1024px) 33vw, 50vw"
              className="h-auto w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
            <span className="absolute inset-0 bg-charcoal/0 transition group-hover:bg-charcoal/15" />
          </button>
        ))}
      </div>

      {open !== null && shown[open] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/95 p-4" role="dialog" aria-modal="true" aria-label={shown[open].alt} onClick={() => setOpen(null)}>
          <button type="button" className="absolute right-4 top-4 p-2 text-white/80 hover:text-white" aria-label="Close" onClick={() => setOpen(null)}>
            <Close />
          </button>
          <button type="button" className="absolute left-2 p-3 text-white/70 hover:text-white sm:left-6" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); step(-1); }}>
            <ChevronLeft width={32} height={32} />
          </button>
          <figure className="relative h-[80vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <Image src={unsplash(shown[open].url, 2000)} alt={shown[open].alt} fill sizes="100vw" className="object-contain" />
            <figcaption className="absolute -bottom-8 left-0 right-0 text-center text-sm text-white/70">{shown[open].alt}</figcaption>
          </figure>
          <button type="button" className="absolute right-2 p-3 text-white/70 hover:text-white sm:right-6" aria-label="Next image" onClick={(e) => { e.stopPropagation(); step(1); }}>
            <ChevronRight width={32} height={32} />
          </button>
        </div>
      )}
    </>
  );
}
