import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { getContent } from "@/lib/data";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/schedule", label: "Schedule" },
  { href: "/admin/bookings", label: "Bookings & attendance" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/memberships", label: "Memberships" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/manage/classes", label: "Classes" },
  { href: "/admin/manage/instructors", label: "Instructors" },
  { href: "/admin/manage/packages", label: "Packages & pricing" },
  { href: "/admin/manage/gallery", label: "Gallery" },
  { href: "/admin/manage/testimonials", label: "Testimonials" },
  { href: "/admin/manage/faqs", label: "FAQ" },
  { href: "/admin/content", label: "Website content" },
  { href: "/admin/messages", label: "Messages & newsletter" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [{ profile }, { settings }] = await Promise.all([requireAdmin(), getContent()]);
  return (
    <div className="min-h-screen bg-[#F3EFE9] lg:flex">
      <aside className="border-b border-charcoal/10 bg-charcoal text-ivory lg:fixed lg:inset-y-0 lg:w-64 lg:overflow-y-auto lg:border-0">
        <div className="flex items-center justify-between px-6 py-5 lg:block">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="text-gold" width={28} height={28} />
            <span className="font-serif text-lg">{settings.studio_name}</span>
          </Link>
          <p className="mt-1 hidden text-xs text-ivory/50 lg:block">Admin · {profile?.full_name || profile?.email}</p>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-6">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 rounded-lg px-3 py-2 text-sm text-ivory/75 transition hover:bg-white/10 hover:text-white">
              {n.label}
            </Link>
          ))}
          <div className="mt-2 flex shrink-0 gap-1 border-white/10 lg:mt-4 lg:flex-col lg:border-t lg:pt-4">
            <Link href="/" className="rounded-lg px-3 py-2 text-sm text-ivory/60 hover:bg-white/10">View website</Link>
            <form action={signOut}><button className="w-full rounded-lg px-3 py-2 text-left text-sm text-ivory/60 hover:bg-white/10">Sign out</button></form>
          </div>
        </nav>
      </aside>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:ml-64 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
