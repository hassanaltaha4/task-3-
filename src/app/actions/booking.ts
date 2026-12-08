"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/time";
import type { FormState } from "./auth";

const id = z.string().uuid();

async function sessionLabel(sessionId: string) {
  const { data } = await createClient()
    .from("class_sessions")
    .select("starts_at, class:classes(name), instructor:instructors(name)")
    .eq("id", sessionId)
    .single();
  const s = data as unknown as { starts_at: string; class: { name: string }; instructor: { name: string } | null } | null;
  if (!s) return "your class";
  return `${s.class.name} on ${formatDateTime(s.starts_at)}${s.instructor ? ` with ${s.instructor.name}` : ""}`;
}

function refresh() {
  revalidatePath("/schedule");
  revalidatePath("/account", "layout");
}

export async function bookSession(sessionId: string): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Booking is disabled in demo mode. Connect Supabase to enable it." };
  const current = await getCurrentUser();
  if (!current) return { error: "signin" };
  if (!id.safeParse(sessionId).success) return { error: "Invalid class" };

  const { error } = await createClient().rpc("book_session", { p_session: sessionId });
  if (error) return { error: error.message };

  const label = await sessionLabel(sessionId);
  await notify(current.user.id, "booking_confirmed", "Your booking is confirmed", `You're booked into ${label}. Need to change plans? Manage your booking from your account.`);
  refresh();
  return { ok: true, message: `Booked: ${label}. A confirmation is on its way.` };
}

export async function cancelBooking(bookingId: string): Promise<FormState> {
  const current = await getCurrentUser();
  if (!current) return { error: "Please sign in" };
  if (!id.safeParse(bookingId).success) return { error: "Invalid booking" };
  const supabase = createClient();

  const { data: booking } = await supabase.from("bookings").select("session_id").eq("id", bookingId).single();
  const { data: refunded, error } = await supabase.rpc("cancel_booking", { p_booking: bookingId });
  if (error) return { error: error.message };

  const label = booking ? await sessionLabel(booking.session_id) : "your class";
  const note = refunded ? "The session has been returned to your account." : "As this was inside the cancellation window, the session has been used.";
  await notify(current.user.id, "booking_cancelled", "Booking cancelled", `Your booking for ${label} has been cancelled. ${note}`);
  refresh();
  return { ok: true, message: `Booking cancelled. ${note}` };
}

export async function rescheduleBooking(bookingId: string, newSessionId: string): Promise<FormState> {
  const current = await getCurrentUser();
  if (!current) return { error: "Please sign in" };
  if (!id.safeParse(bookingId).success || !id.safeParse(newSessionId).success) return { error: "Invalid selection" };

  const { error } = await createClient().rpc("reschedule_booking", { p_booking: bookingId, p_new_session: newSessionId });
  if (error) return { error: error.message };

  const label = await sessionLabel(newSessionId);
  await notify(current.user.id, "booking_confirmed", "Booking rescheduled", `Your booking has been moved to ${label}.`);
  refresh();
  return { ok: true, message: `Moved to ${label}.` };
}
