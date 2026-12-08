import type { Metadata } from "next";
import { Gallery } from "@/components/gallery";
import { PageHero } from "@/components/ui";
import { getGallery } from "@/lib/data";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Step inside the studio — our space, equipment, group and private sessions, instructors and atmosphere.",
};

export default async function GalleryPage() {
  const images = await getGallery();
  return (
    <>
      <PageHero eyebrow="Gallery" title="Inside the studio" intro="Light, calm and beautifully equipped — a space designed for focus." image="https://images.unsplash.com/photo-1717500252297-b09508db7ceb" />
      <section className="container-x py-20 lg:py-28">
        <Gallery images={images} />
      </section>
    </>
  );
}
