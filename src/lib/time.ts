import { env } from "./env";

const tz = env.timezone;

function partsIn(date: Date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>;
}

/** Convert a wall-clock date/time in the studio timezone to a UTC Date. */
export function zonedToUtc(dateStr: string, timeStr: string): Date {
  const guess = new Date(`${dateStr}T${timeStr.length === 5 ? timeStr + ":00" : timeStr}Z`);
  const p = partsIn(guess);
  const asIfUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return new Date(guess.getTime() - (asIfUtc - guess.getTime()));
}

/** YYYY-MM-DD of a moment, in the studio timezone. */
export function dateKey(date: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(date));
}

/** HH:mm of a moment, in the studio timezone. */
export function timeKey(date: Date | string): string {
  const p = partsIn(new Date(date));
  return `${p.hour}:${p.minute}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday (YYYY-MM-DD) of the week containing dateStr. */
export function weekStart(dateStr: string): string {
  const day = (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(dateStr, -day);
}

export function weekdayIndex(dateStr: string): number {
  return (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7;
}

export function formatTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

export function formatDate(date: Date | string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...opts }).format(new Date(date));
}

export function formatDateTime(date: Date | string) {
  return `${formatDate(date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${formatTime(date)}`;
}

/** Label for a YYYY-MM-DD key (no timezone shifting). */
export function formatDayKey(dateStr: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(new Date(`${dateStr}T12:00:00Z`));
}

export function money(cents: number, currency = env.currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
