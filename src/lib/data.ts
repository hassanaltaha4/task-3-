import "server-only";
import { env, isSupabaseConfigured } from "./env";
import sample from "./sample-data.json";
import { createPublicClient } from "./supabase/server";
import { addDays, dateKey, weekdayIndex, zonedToUtc } from "./time";
import type { ClassItem, Faq, GalleryImage, Instructor, Package, ScheduleSession, SiteContent, Testimonial } from "./types";

/*
 * Public data access. With Supabase connected everything comes from the
 * database (and is editable in the admin dashboard). Without it, the site
 * renders the sample content so the design can be previewed immediately.
 */

const demoInstructors: Instructor[] = sample.instructors.map((i) => ({ ...i, id: `demo-${i.slug}` }));
const demoClasses: ClassItem[] = sample.classes.map(({ instructor, ...c }) => {
  const ins = demoInstructors.find((i) => i.slug === instructor) ?? null;
  return { ...c, id: `demo-${c.slug}`, instructor_id: ins?.id ?? null, instructor: ins };
});
const demoPackages: Package[] = sample.packages.map((p) => ({
  ...p,
  id: `demo-${p.slug}`,
  currency: env.currency,
  kind: p.kind as Package["kind"],
}));

function db() {
  return createPublicClient();
}

export async function getContent(): Promise<SiteContent> {
  const base = sample.content as SiteContent;
  if (!isSupabaseConfigured) return base;
  const { data } = await db().from("site_content").select("key, value");
  const merged = { ...base } as Record<string, unknown>;
  for (const row of data ?? []) {
    merged[row.key] = { ...(merged[row.key] as object), ...(row.value as object) };
  }
  return merged as SiteContent;
}

export async function getInstructors(): Promise<Instructor[]> {
  if (!isSupabaseConfigured) return demoInstructors;
  const { data } = await db().from("instructors").select("*").eq("is_active", true).order("sort");
  return data ?? [];
}

export async function getInstructor(slug: string): Promise<Instructor | null> {
  return (await getInstructors()).find((i) => i.slug === slug) ?? null;
}

const classSelect = "*, instructor:instructors(id, slug, name, title, photo_url)";

export async function getClasses(): Promise<ClassItem[]> {
  if (!isSupabaseConfigured) return demoClasses;
  const { data } = await db().from("classes").select(classSelect).eq("is_active", true).order("sort");
  return (data as ClassItem[]) ?? [];
}

export async function getClass(slug: string): Promise<ClassItem | null> {
  return (await getClasses()).find((c) => c.slug === slug) ?? null;
}

export async function getPackages(): Promise<Package[]> {
  if (!isSupabaseConfigured) return demoPackages;
  const { data } = await db().from("packages").select("*").eq("is_active", true).order("sort");
  return data ?? [];
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (!isSupabaseConfigured) return sample.testimonials.map((t, i) => ({ ...t, id: `t${i}` }));
  const { data } = await db().from("testimonials").select("*").eq("is_published", true).order("sort");
  return data ?? [];
}

export async function getGallery(): Promise<GalleryImage[]> {
  if (!isSupabaseConfigured) return sample.gallery.map((g, i) => ({ ...g, id: `g${i}` }));
  const { data } = await db().from("gallery_images").select("*").eq("is_published", true).order("sort");
  return data ?? [];
}

export async function getFaqs(): Promise<Faq[]> {
  if (!isSupabaseConfigured) return sample.faqs.map((f, i) => ({ ...f, id: `f${i}` }));
  const { data } = await db().from("faqs").select("*").order("sort");
  return data ?? [];
}

/** Sessions between two YYYY-MM-DD dates (inclusive start, exclusive end) in studio time. */
export async function getSchedule(fromKey: string, toKey: string): Promise<ScheduleSession[]> {
  const from = zonedToUtc(fromKey, "00:00");
  const to = zonedToUtc(toKey, "00:00");
  if (isSupabaseConfigured) {
    const { data } = await db().rpc("get_schedule", { p_from: from.toISOString(), p_to: to.toISOString() });
    return (data as ScheduleSession[]) ?? [];
  }
  // Demo: build sessions from the weekly template.
  const out: ScheduleSession[] = [];
  for (let day = fromKey; day < toKey; day = addDays(day, 1)) {
    for (const slot of sample.schedule_template.filter((s) => s.day === weekdayIndex(day))) {
      const cls = demoClasses.find((c) => c.slug === slot.class)!;
      const ins = demoInstructors.find((i) => i.slug === slot.instructor);
      const start = zonedToUtc(day, slot.time);
      const seed = (day.charCodeAt(9) + slot.time.charCodeAt(1)) % cls.max_participants;
      out.push({
        id: `demo-${day}-${slot.time}`,
        class_id: cls.id,
        class_name: cls.name,
        class_slug: cls.slug,
        level: cls.level,
        instructor_id: ins?.id ?? null,
        instructor_name: ins?.name ?? null,
        starts_at: start.toISOString(),
        ends_at: new Date(start.getTime() + cls.duration_min * 60000).toISOString(),
        capacity: cls.max_participants,
        booked: seed,
        status: "scheduled",
        room: null,
      });
    }
  }
  return out;
}

export function todayKey() {
  return dateKey(new Date());
}
