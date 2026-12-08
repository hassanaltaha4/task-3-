import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { requireUser } from "@/lib/auth";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireUser();
  const name = profile?.full_name || user.email;
  return (
    <div className="container-x min-h-screen pb-24 pt-32">
      <div className="flex flex-col justify-between gap-6 border-b border-charcoal/10 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-3 text-4xl sm:text-5xl">Hello, {name?.split(" ")[0]}</h1>
        </div>
        <div className="flex gap-3">
          {profile?.role === "admin" && <Link href="/admin" className="btn-outline btn-sm">Admin dashboard</Link>}
          <form action={signOut}><button className="btn-outline btn-sm">Sign out</button></form>
        </div>
      </div>
      <nav className="mt-6 flex gap-6 overflow-x-auto text-[12px] font-medium uppercase tracking-[0.14em]" aria-label="Account">
        <Link href="/account" className="link-underline py-2">Overview</Link>
        <Link href="/account/history" className="link-underline py-2">History</Link>
        <Link href="/account/profile" className="link-underline py-2">Profile</Link>
      </nav>
      <div className="mt-10">{children}</div>
    </div>
  );
}
