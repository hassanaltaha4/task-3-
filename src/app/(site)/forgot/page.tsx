import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" intro="Enter your email and we'll send you a secure link to set a new password." footer={<Link href="/login" className="underline">Back to sign in</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}
