import type { BookingSettings } from "./settings";

export const ATELIER_TZ = "Africa/Addis_Ababa";

/** Today's date (YYYY-MM-DD) in Addis Ababa, regardless of the visitor's timezone. */
export function todayInAddis(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ATELIER_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const d = fromIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/** Whether a day can be booked: not in the past, not a closed weekday, within the booking window. */
export function isBookableDay(iso: string, settings: BookingSettings, today: string = todayInAddis()): boolean {
  if (iso < today) return false;
  if (iso > addDays(today, settings.max_days_ahead)) return false;
  const weekday = fromIsoDate(iso).getDay();
  return !settings.closed_weekdays.includes(weekday);
}

/** Slots still open on a day. Same-day slots that already started (Addis time) are dropped. */
export function availableSlots(
  iso: string,
  settings: BookingSettings,
  booked: string[],
  now: Date = new Date(),
): { time: string; available: boolean }[] {
  const today = todayInAddis(now);
  const currentTime = new Intl.DateTimeFormat("en-GB", { timeZone: ATELIER_TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  return settings.slots.map((time) => ({
    time,
    available: !booked.includes(time) && !(iso === today && time <= currentTime),
  }));
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((fromIsoDate(toIso).getTime() - fromIsoDate(fromIso).getTime()) / 86_400_000);
}

export function bookingReference(id: string): string {
  return `SF-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export function formatSlot(time: string, lang: "en" | "am"): string {
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  if (lang === "am") {
    // Ethiopian clock: hours counted from 6 am / 6 pm.
    const eth = ((h + 18) % 12) || 12;
    const period = h >= 6 && h < 12 ? "ጠዋት" : h >= 12 && h < 18 ? "ከሰዓት" : "ምሽት";
    return `${period} ${eth}:${mStr} (${time})`;
  }
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return `${h12}:${mStr} ${suffix}`;
}
