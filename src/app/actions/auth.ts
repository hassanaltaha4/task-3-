"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { env, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok?: boolean; error?: string; message?: string };

const demoError = { error: "Accounts are disabled in demo mode. Connect Supabase to enable sign-up (see README)." };

function safeNext(next: FormDataEntryValue | null) {
  const n = String(next || "/account");
  return n.startsWith("/") && !n.startsWith("//") ? n : "/account";
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return demoError;
  const parsed = z
    .object({ email: z.string().email("Enter a valid email"), password: z.string().min(1, "Enter your password") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await createClient().auth.signInWithPassword(parsed.data);
  if (error) return { error: "Incorrect email or password" };
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return demoError;
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Enter your full name").max(100),
      email: z.string().email("Enter a valid email"),
      phone: z.string().trim().max(30).optional(),
      password: z.string().min(8, "Password must be at least 8 characters"),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { email, password, full_name, phone } = parsed.data;
  const { data, error } = await createClient().auth.signUp({
    email,
    password,
    options: { data: { full_name, phone }, emailRedirectTo: `${env.siteUrl}/auth/callback?next=/account` },
  });
  if (error) return { error: error.message };
  if (!data.session) {
    return { ok: true, message: "Almost there — check your inbox to confirm your email, then sign in." };
  }
  redirect(safeNext(formData.get("next")));
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return demoError;
  const email = String(formData.get("email") || "");
  if (!z.string().email().safeParse(email).success) return { error: "Enter a valid email" };
  await createClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${env.siteUrl}/auth/callback?next=/account/profile`,
  });
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function signOut() {
  if (isSupabaseConfigured) await createClient().auth.signOut();
  redirect("/");
}
