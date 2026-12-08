"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient, createPublicClient } from "@/lib/supabase/server";
import type { FormState } from "./auth";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email"),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().max(150).optional(),
  message: z.string().trim().min(10, "Your message should be at least 10 characters").max(4000),
  website: z.string().max(0).optional(), // honeypot
});

export async function submitContact(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { website: _hp, ...row } = parsed.data;
  if (isSupabaseConfigured) {
    const { error } = await createPublicClient().from("contact_messages").insert(row);
    if (error) return { error: "Sorry, your message could not be sent. Please try again or call us." };
  }
  return { ok: true, message: "Thank you — your message has been received. We'll reply within one working day." };
}

export async function subscribeNewsletter(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: "Please enter a valid email" };
  if (isSupabaseConfigured) {
    const { error } = await createPublicClient().from("newsletter_subscribers").insert({ email });
    if (error && error.code !== "23505") return { error: "Something went wrong. Please try again." };
  }
  return { ok: true, message: "You're on the list. Welcome!" };
}

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Please enter your name").max(100),
      phone: z.string().trim().max(30).optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await createClient()
    .from("profiles")
    .update({
      ...parsed.data,
      whatsapp_opt_in: formData.get("whatsapp_opt_in") === "on",
      marketing_opt_in: formData.get("marketing_opt_in") === "on",
    })
    .eq("id", user.id);
  if (error) return { error: error.message };

  const password = String(formData.get("password") || "");
  if (password) {
    if (password.length < 8) return { error: "New password must be at least 8 characters" };
    const { error: pwError } = await createClient().auth.updateUser({ password });
    if (pwError) return { error: pwError.message };
  }
  revalidatePath("/account", "layout");
  return { ok: true, message: "Your profile has been saved." };
}
