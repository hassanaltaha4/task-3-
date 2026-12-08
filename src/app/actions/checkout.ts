"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

/** Starts a Stripe Checkout for a package. Card details never touch our server. */
export async function startCheckout(formData: FormData) {
  const packageId = String(formData.get("packageId") || "");
  if (!isSupabaseConfigured) redirect("/pricing?notice=demo");

  const current = await getCurrentUser();
  if (!current) redirect(`/login?next=${encodeURIComponent("/pricing")}`);

  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect("/pricing?notice=payments");

  const { data: pkg } = await db.from("packages").select("*").eq("id", packageId).eq("is_active", true).single();
  if (!pkg) redirect("/pricing?notice=missing");

  if (pkg.kind === "intro") {
    const { count } = await db
      .from("payments")
      .select("id, packages!inner(kind)", { count: "exact", head: true })
      .eq("user_id", current.user.id)
      .eq("status", "paid")
      .eq("packages.kind", "intro");
    if (count) redirect("/pricing?notice=intro-used");
  }

  const { data: payment, error } = await db
    .from("payments")
    .insert({
      user_id: current.user.id,
      package_id: pkg.id,
      amount_cents: pkg.price_cents,
      currency: pkg.currency,
      provider: "stripe",
    })
    .select("id")
    .single();
  if (error || !payment) redirect("/pricing?notice=error");

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: current.user.email ?? undefined,
    client_reference_id: current.user.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: pkg.currency,
          unit_amount: pkg.price_cents,
          product_data: { name: pkg.name, description: pkg.description ?? undefined },
        },
      },
    ],
    metadata: { payment_id: payment.id, user_id: current.user.id, package_id: pkg.id },
    payment_intent_data: { metadata: { payment_id: payment.id } },
    success_url: `${env.siteUrl}/account?purchase=success`,
    cancel_url: `${env.siteUrl}/pricing?notice=cancelled`,
  });

  await db.from("payments").update({ provider_ref: session.id }).eq("id", payment.id);
  redirect(session.url!);
}
