import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import { getContent } from "@/lib/data";
import { env } from "@/lib/env";
import "./globals.css";

const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-sans", display: "swap", weight: ["300", "400", "500", "600"] });

export async function generateMetadata(): Promise<Metadata> {
  const { settings, hero } = await getContent();
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: `${settings.studio_name} — ${settings.tagline}`, template: `%s · ${settings.studio_name}` },
    description: hero.subheadline,
    openGraph: {
      type: "website",
      siteName: settings.studio_name,
      title: `${settings.studio_name} — ${hero.headline}`,
      description: hero.subheadline,
      images: [{ url: `${hero.image}?w=1200&h=630&fit=crop&q=75`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#F8F5F0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
