// Seeds the database with the sample content in src/lib/sample-data.json
// and generates the next 4 weeks of classes from the weekly template.
//
// Usage:  npm run seed            (reads .env.local)
// Safe to re-run: catalogue rows are upserted by slug, and sessions are only
// generated for days that have none yet.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const tz = process.env.NEXT_PUBLIC_STUDIO_TIMEZONE || "UTC";
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const data = JSON.parse(readFileSync(new URL("../src/lib/sample-data.json", import.meta.url), "utf8"));

function check(res, what) {
  if (res.error) {
    console.error(`Failed: ${what}:`, res.error.message);
    process.exit(1);
  }
  return res.data;
}

// Convert a wall-clock time in the studio timezone to a UTC Date.
function zoned(dateStr, timeStr) {
  const guess = new Date(`${dateStr}T${timeStr}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(guess).map((p) => [p.type, p.value]),
  );
  const asIfUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess.getTime() - (asIfUtc - guess.getTime()));
}

console.log("Seeding site content…");
for (const [k, value] of Object.entries(data.content)) {
  check(await db.from("site_content").upsert({ key: k, value }), `content ${k}`);
}

console.log("Seeding instructors…");
const instructors = check(
  await db.from("instructors").upsert(data.instructors.map((i, sort) => ({ ...i, sort })), { onConflict: "slug" }).select("id, slug"),
  "instructors",
);
const instructorId = Object.fromEntries(instructors.map((i) => [i.slug, i.id]));

console.log("Seeding classes…");
const classes = check(
  await db
    .from("classes")
    .upsert(
      data.classes.map(({ instructor, ...c }, sort) => ({ ...c, sort, instructor_id: instructorId[instructor] ?? null })),
      { onConflict: "slug" },
    )
    .select("id, slug, duration_min, max_participants"),
  "classes",
);
const classBySlug = Object.fromEntries(classes.map((c) => [c.slug, c]));

console.log("Seeding packages…");
const currency = process.env.NEXT_PUBLIC_CURRENCY || "usd";
check(
  await db.from("packages").upsert(data.packages.map((p, sort) => ({ ...p, sort, currency })), { onConflict: "slug" }),
  "packages",
);

for (const [table, rows] of [["testimonials", data.testimonials], ["gallery_images", data.gallery], ["faqs", data.faqs]]) {
  const { count } = await db.from(table).select("*", { count: "exact", head: true });
  if (!count) {
    console.log(`Seeding ${table}…`);
    check(await db.from(table).insert(rows.map((r, sort) => ({ ...r, sort }))), table);
  }
}

console.log("Generating 4 weeks of classes…");
const today = new Date();
const sessions = [];
for (let offset = 0; offset < 28; offset++) {
  const d = new Date(today.getTime() + offset * 86400000);
  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d); // YYYY-MM-DD
  const weekday = (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = Monday
  const dayStart = zoned(dateStr, "00:00");
  const dayEnd = new Date(dayStart.getTime() + 86400000);
  const { count } = await db
    .from("class_sessions")
    .select("*", { count: "exact", head: true })
    .gte("starts_at", dayStart.toISOString())
    .lt("starts_at", dayEnd.toISOString());
  if (count) continue;
  for (const slot of data.schedule_template.filter((s) => s.day === weekday)) {
    const cls = classBySlug[slot.class];
    if (!cls) continue;
    const start = zoned(dateStr, slot.time);
    sessions.push({
      class_id: cls.id,
      instructor_id: instructorId[slot.instructor] ?? null,
      starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + cls.duration_min * 60000).toISOString(),
      capacity: cls.max_participants,
      room: cls.max_participants > 3 ? "Studio 1" : "Private suite",
    });
  }
}
if (sessions.length) check(await db.from("class_sessions").insert(sessions), "sessions");

console.log(`Done. ${sessions.length} sessions created.`);
