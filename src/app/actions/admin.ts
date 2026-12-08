"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resources } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDateTime, zonedToUtc } from "@/lib/time";

function back(path: string, params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`${path}${path.includes("?") ? "&" : "?"}${qs}`);
}

function refreshSite() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Generic CRUD for the resources in lib/admin-resources.ts
// ---------------------------------------------------------------------------

async function uploadImage(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Please upload an image file");
  if (file.size > 8 * 1024 * 1024) throw new Error("Images must be under 8 MB");
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}

export async function saveRecord(resourceKey: string, id: string | null, formData: FormData) {
  await requireAdmin();
  const resource = resources[resourceKey];
  if (!resource) throw new Error("Unknown resource");
  const path = `/admin/manage/${resourceKey}`;
  const row: Record<string, unknown> = {};

  try {
    for (const f of resource.fields) {
      const raw = formData.get(f.name);
      const value = typeof raw === "string" ? raw.trim() : "";
      switch (f.type) {
        case "bool":
          row[f.name] = raw === "on";
          break;
        case "number":
          row[f.name] = value === "" ? null : Number(value);
          if (value !== "" && Number.isNaN(row[f.name])) throw new Error(`${f.label} must be a number`);
          break;
        case "money":
          if (value === "" || Number.isNaN(Number(value))) throw new Error(`${f.label} must be a number`);
          row[f.name] = Math.round(Number(value) * 100);
          break;
        case "list":
          row[f.name] = value.split("\n").map((s) => s.trim()).filter(Boolean);
          break;
        case "relation":
          row[f.name] = value || null;
          break;
        case "image": {
          const file = formData.get(`${f.name}__file`);
          row[f.name] = file instanceof File && file.size > 0 ? await uploadImage(file) : value || null;
          break;
        }
        default:
          row[f.name] = value === "" ? null : value;
      }
      if (f.required && (row[f.name] === null || row[f.name] === "")) throw new Error(`${f.label} is required`);
    }
    if ("slug" in row && typeof row.slug === "string" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug)) {
      throw new Error("Slug may only contain lowercase letters, numbers and hyphens");
    }
  } catch (e) {
    back(`${path}?${id ? `edit=${id}` : "new=1"}`, { err: (e as Error).message });
  }

  const supabase = createClient();
  const { error } = id ? await supabase.from(resource.table).update(row).eq("id", id) : await supabase.from(resource.table).insert(row);
  if (error) back(`${path}?${id ? `edit=${id}` : "new=1"}`, { err: error.message });
  refreshSite();
  back(path, { msg: `${resource.singular[0].toUpperCase()}${resource.singular.slice(1)} saved` });
}

export async function deleteRecord(resourceKey: string, id: string) {
  await requireAdmin();
  const resource = resources[resourceKey];
  if (!resource) throw new Error("Unknown resource");
  const { error } = await createClient().from(resource.table).delete().eq("id", id);
  const path = `/admin/manage/${resourceKey}`;
  if (error) back(path, { err: error.message.includes("foreign key") ? "This item is in use. Hide it instead of deleting it." : error.message });
  refreshSite();
  back(path, { msg: "Deleted" });
}

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------

export async function createSessions(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const classId = String(formData.get("class_id") || "");
  const instructorId = String(formData.get("instructor_id") || "") || null;
  const date = String(formData.get("date") || "");
  const time = String(formData.get("time") || "");
  const weeks = Math.min(Math.max(Number(formData.get("repeat_weeks") || 1), 1), 26);
  const room = String(formData.get("room") || "") || null;

  const { data: cls } = await supabase.from("classes").select("duration_min, max_participants").eq("id", classId).single();
  if (!cls || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) back("/admin/schedule", { err: "Please choose a class, date and time" });
  const capacity = Number(formData.get("capacity") || cls!.max_participants);

  const rows = Array.from({ length: weeks }, (_, w) => {
    const start = zonedToUtc(addDays(date, w * 7), time);
    return {
      class_id: classId,
      instructor_id: instructorId,
      starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + cls!.duration_min * 60000).toISOString(),
      capacity,
      room,
    };
  });
  const { error } = await supabase.from("class_sessions").insert(rows);
  if (error) back("/admin/schedule", { err: error.message });
  revalidatePath("/schedule");
  back(`/admin/schedule?week=${date}`, { msg: `${rows.length} class${rows.length > 1 ? "es" : ""} added` });
}

async function bookedOn(sessionId: string) {
  const { data } = await createClient().from("bookings").select("id, user_id").eq("session_id", sessionId).eq("status", "booked");
  return data ?? [];
}

export async function updateSession(sessionId: string, formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const date = String(formData.get("date"));
  const time = String(formData.get("time"));
  const instructorId = String(formData.get("instructor_id") || "") || null;
  const capacity = Number(formData.get("capacity"));
  const { data: s } = await supabase.from("class_sessions").select("starts_at, ends_at, instructor_id, class:classes(name)").eq("id", sessionId).single();
  if (!s) back("/admin/schedule", { err: "Session not found" });

  const start = zonedToUtc(date, time);
  const duration = new Date(s!.ends_at).getTime() - new Date(s!.starts_at).getTime();
  const { error } = await supabase
    .from("class_sessions")
    .update({ starts_at: start.toISOString(), ends_at: new Date(start.getTime() + duration).toISOString(), instructor_id: instructorId, capacity })
    .eq("id", sessionId);
  if (error) back(`/admin/schedule?session=${sessionId}`, { err: error.message });

  const changed = start.getTime() !== new Date(s!.starts_at).getTime() || instructorId !== s!.instructor_id;
  if (changed) {
    const name = (s!.class as unknown as { name: string }).name;
    for (const b of await bookedOn(sessionId)) {
      await notify(b.user_id, "schedule_changed", `Schedule change: ${name}`, `Please note: your ${name} class has been updated and now takes place on ${formatDateTime(start)}. If the new time doesn't suit you, you can cancel free of charge from your account.`);
    }
  }
  revalidatePath("/schedule");
  back(`/admin/schedule?week=${date}`, { msg: changed ? "Class updated and booked clients notified" : "Class updated" });
}

export async function cancelSession(sessionId: string) {
  await requireAdmin();
  const supabase = createClient();
  const { data: s } = await supabase.from("class_sessions").select("starts_at, class:classes(name)").eq("id", sessionId).single();
  const booked = await bookedOn(sessionId);
  for (const b of booked) await supabase.rpc("cancel_booking", { p_booking: b.id }); // admin cancel always refunds
  await supabase.from("class_sessions").update({ status: "cancelled" }).eq("id", sessionId);
  if (s) {
    const name = (s.class as unknown as { name: string }).name;
    for (const b of booked) {
      await notify(b.user_id, "schedule_changed", `Class cancelled: ${name}`, `We're sorry — ${name} on ${formatDateTime(s.starts_at)} has been cancelled. Your session has been returned to your account so you can book another class.`);
    }
  }
  revalidatePath("/schedule");
  back("/admin/schedule", { msg: `Class cancelled${booked.length ? ` and ${booked.length} client(s) refunded & notified` : ""}` });
}

export async function deleteSession(sessionId: string) {
  await requireAdmin();
  const supabase = createClient();
  const { count } = await supabase.from("bookings").select("id", { count: "exact", head: true }).eq("session_id", sessionId);
  if (count) back("/admin/schedule", { err: "This class has bookings — cancel it instead of deleting it" });
  await supabase.from("class_sessions").delete().eq("id", sessionId);
  revalidatePath("/schedule");
  back("/admin/schedule", { msg: "Class deleted" });
}

// ---------------------------------------------------------------------------
// Bookings & attendance
// ---------------------------------------------------------------------------

export async function setBookingStatus(bookingId: string, status: "attended" | "no_show" | "booked", returnTo: string) {
  await requireAdmin();
  const { error } = await createClient().from("bookings").update({ status }).eq("id", bookingId);
  back(returnTo, error ? { err: error.message } : { msg: "Attendance updated" });
}

export async function adminCancelBooking(bookingId: string, returnTo: string) {
  await requireAdmin();
  const { error } = await createClient().rpc("cancel_booking", { p_booking: bookingId });
  back(returnTo, error ? { err: error.message } : { msg: "Booking cancelled and session returned" });
}

// ---------------------------------------------------------------------------
// Customers, memberships & payments
// ---------------------------------------------------------------------------

export async function setRole(userId: string, formData: FormData) {
  const { user } = await requireAdmin();
  const role = String(formData.get("role"));
  if (!["customer", "instructor", "admin"].includes(role)) back(`/admin/customers?id=${userId}`, { err: "Invalid role" });
  if (userId === user.id && role !== "admin") back(`/admin/customers?id=${userId}`, { err: "You cannot remove your own admin access" });
  const { error } = await createClient().from("profiles").update({ role }).eq("id", userId);
  back(`/admin/customers?id=${userId}`, error ? { err: error.message } : { msg: "Role updated" });
}

export async function saveCustomerNotes(userId: string, formData: FormData) {
  await requireAdmin();
  const { error } = await createClient()
    .from("profiles")
    .update({ notes: String(formData.get("notes") || ""), phone: String(formData.get("phone") || "") || null, full_name: String(formData.get("full_name") || "") })
    .eq("id", userId);
  back(`/admin/customers?id=${userId}`, error ? { err: error.message } : { msg: "Customer saved" });
}

/** Records an in-studio / bank / local-gateway payment and grants the package. */
export async function recordManualPayment(userId: string, formData: FormData) {
  await requireAdmin();
  const supabase = createClient();
  const packageId = String(formData.get("package_id") || "");
  const provider = String(formData.get("provider") || "manual");
  const { data: pkg } = await supabase.from("packages").select("*").eq("id", packageId).single();
  if (!pkg) back(`/admin/customers?id=${userId}`, { err: "Choose a package" });
  const amount = formData.get("amount") ? Math.round(Number(formData.get("amount")) * 100) : pkg!.price_cents;

  const { data: payment, error } = await supabase
    .from("payments")
    .insert({ user_id: userId, package_id: pkg!.id, amount_cents: amount, currency: pkg!.currency, provider, status: "paid", paid_at: new Date().toISOString(), provider_ref: String(formData.get("reference") || "") || null })
    .select("id")
    .single();
  if (error || !payment) back(`/admin/customers?id=${userId}`, { err: error?.message ?? "Could not record payment" });
  const { error: gErr } = await supabase.rpc("grant_package", { p_user: userId, p_package: pkg!.id, p_payment: payment!.id });
  if (gErr) back(`/admin/customers?id=${userId}`, { err: gErr.message });
  await notify(userId, "payment_succeeded", "Your package is ready", `${pkg!.name} has been added to your account. You can now book classes on the schedule.`);
  back(`/admin/customers?id=${userId}`, { msg: `${pkg!.name} granted` });
}

export async function adjustMembership(membershipId: string, returnTo: string, formData: FormData) {
  await requireAdmin();
  const expires = String(formData.get("expires_at") || "");
  const update: Record<string, unknown> = {
    sessions_used: Math.max(Number(formData.get("sessions_used") || 0), 0),
    status: String(formData.get("status") || "active"),
  };
  if (/^\d{4}-\d{2}-\d{2}$/.test(expires)) update.expires_at = zonedToUtc(expires, "23:59").toISOString();
  const { error } = await createClient().from("memberships").update(update).eq("id", membershipId);
  back(returnTo, error ? { err: error.message } : { msg: "Membership updated" });
}

export async function refundPayment(paymentId: string) {
  await requireAdmin();
  const supabase = createClient();
  const { data: p } = await supabase.from("payments").select("*").eq("id", paymentId).single();
  if (!p || p.status !== "paid") back("/admin/payments", { err: "Only paid payments can be refunded" });

  if (p!.provider === "stripe") {
    const stripe = getStripe();
    if (!stripe) back("/admin/payments", { err: "Stripe is not configured" });
    if (!p!.provider_ref?.startsWith("pi_")) back("/admin/payments", { err: "No Stripe payment reference — refund it in the Stripe dashboard" });
    try {
      await stripe!.refunds.create({ payment_intent: p!.provider_ref! });
    } catch (e) {
      back("/admin/payments", { err: `Stripe: ${(e as Error).message}` });
    }
  }
  await supabase.from("payments").update({ status: "refunded" }).eq("id", paymentId);
  await supabase.from("memberships").update({ status: "cancelled" }).eq("payment_id", paymentId);
  back("/admin/payments", { msg: p!.provider === "stripe" ? "Refund issued via Stripe" : "Marked as refunded — return the money through the original method" });
}

// ---------------------------------------------------------------------------
// Messages & content
// ---------------------------------------------------------------------------

export async function toggleMessageHandled(id: string, handled: boolean) {
  await requireAdmin();
  await createClient().from("contact_messages").update({ handled }).eq("id", id);
  back("/admin/messages", { msg: handled ? "Marked as handled" : "Marked as open" });
}

export async function saveContent(key: string, formData: FormData) {
  await requireAdmin();
  const value: Record<string, unknown> = {};
  try {
    for (const [name, raw] of Array.from(formData.entries())) {
      if (name.startsWith("$")) continue;
      const [kind, field] = name.split(":");
      const v = String(raw);
      if (kind === "s") value[field] = v;
      else if (kind === "n") value[field] = Number(v);
      else if (kind === "j") {
        try {
          value[field] = JSON.parse(v);
        } catch {
          throw new Error(`"${field}" is not valid JSON`);
        }
      }
    }
    for (const field of String(formData.get("$bools") || "").split(",").filter(Boolean)) {
      value[field] = formData.get(`b:${field}`) === "on";
    }
  } catch (e) {
    back(`/admin/content?key=${key}`, { err: (e as Error).message });
  }
  const { error } = await createClient().from("site_content").upsert({ key, value, updated_at: new Date().toISOString() });
  refreshSite();
  back(`/admin/content?key=${key}`, error ? { err: error.message } : { msg: "Content saved" });
}
