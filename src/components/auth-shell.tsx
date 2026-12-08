import Image from "next/image";
import type { ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { Notice, unsplash } from "./ui";

export function AuthShell({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image src={unsplash("https://images.unsplash.com/photo-1747238415033-b74eec07eb59", 1400)} alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-charcoal/30" />
      </div>
      <div className="flex items-center justify-center px-5 pb-16 pt-32 sm:px-10">
        <div className="w-full max-w-md">
          <h1 className="text-4xl sm:text-5xl">{title}</h1>
          <p className="mb-10 mt-3 text-charcoal/65">{intro}</p>
          {!isSupabaseConfigured && (
            <div className="mb-8">
              <Notice>Demo mode: accounts are disabled until Supabase is connected. See the README for the 10-minute setup.</Notice>
            </div>
          )}
          {children}
          {footer && <div className="mt-8 text-center text-sm text-charcoal/65">{footer}</div>}
        </div>
      </div>
    </section>
  );
}
