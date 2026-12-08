import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";
import { Notice } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const next = searchParams.next ?? "/account";
  return (
    <AuthShell
      title="Welcome back"
      intro="Sign in to book classes and manage your membership."
      footer={<>New to the studio? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-charcoal underline">Create an account</Link></>}
    >
      {searchParams.error && <div className="mb-6"><Notice tone="error">That link has expired or is invalid. Please try again.</Notice></div>}
      <LoginForm next={next} />
    </AuthShell>
  );
}
