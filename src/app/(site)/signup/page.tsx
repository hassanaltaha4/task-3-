import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignupPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = searchParams.next ?? "/pricing";
  return (
    <AuthShell
      title="Join the studio"
      intro="Create your account to book classes, buy packages and track your practice."
      footer={<>Already a member? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-charcoal underline">Sign in</Link></>}
    >
      <SignupForm next={next} />
    </AuthShell>
  );
}
