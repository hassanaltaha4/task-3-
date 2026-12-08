import type { MetadataRoute } from "next";
import { getClasses } from "@/lib/data";
import { env } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/about", "/classes", "/instructors", "/schedule", "/pricing", "/gallery", "/contact", "/faq"];
  const classes = await getClasses();
  return [
    ...pages.map((p) => ({ url: `${env.siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...classes.map((c) => ({ url: `${env.siteUrl}/classes/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
