import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { notify } from "@/lib/notify";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { money } from "@/lib/time";

export const dynamic = "force-dynamic";

/*
 * Stripe webhook. Configure in Stripe -> Developers -> Webhooks:
 *   URL:    https://YOUR_DOMAIN/api/stripe/webhook
 *   Events: checkout.session.completed, checkout.session.expired, charge.refunded
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const db = createAdminClient();
  if (!stripe || !secret || !db) return NextResponse.json({ error: "Not configured" }, { status: 501 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const paymentId = session.metadata?.payment_id;
    if (paymentId && session.payment_status === "paid") {
      const { data: payment } = await db
        .from("payments")
        .update({
          status: "paid",
          paid_at: new Date().toISOString(),
          provider_ref: (session.payment_intent as string) ?? session.id,
        })
        .eq("id", paymentId)
        .neq("status", "paid")
        .select("*, package:packages(name)")
        .maybeSingle();

      if (payment) {
        const { error } = await db.rpc("grant_package", {
          p_user: payment.user_id,
          p_package: payment.package_id,
          p_payment: payment.id,
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        await notify(
          payment.user_id,
          "payment_succeeded",
          "Payment received — thank you",
          `We've received your payment of ${money(payment.amount_cents, payment.currency)} for ${payment.package?.name}. Your sessions are ready to book on the schedule.`,
        );
      }
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.metadata?.payment_id) {
      await db.from("payments").update({ status: "failed" }).eq("id", session.metadata.payment_id).eq("status", "pending");
    }
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const ref = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (ref && charge.refunded) {
      const { data: payment } = await db.from("payments").update({ status: "refunded" }).eq("provider_ref", ref).select("id").maybeSingle();
      if (payment) await db.from("memberships").update({ status: "cancelled" }).eq("payment_id", payment.id);
    }
  }

  return NextResponse.json({ received: true });
}
