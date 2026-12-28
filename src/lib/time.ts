/**
 * Timezone helpers. The visitor's IANA timezone comes from the `tz` cookie
 * (set by <TimezoneSync />), so dates render correctly on the server.
 */

export const DEFAULT_TZ = "UTC";

export function safeTimeZone(tz: string | undefined | null): string {
  if (!tz) return DEFAULT_TZ;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

export function format(date: Date | string, tz: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...options }).format(new Date(date));
}

function parts(date: Date, tz: string) {
  const out: Record<string, number> = {};
  for (const p of new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Offset of `tz` from UTC at `date`, in milliseconds. */
function offsetMs(date: Date, tz: string) {
  const p = parts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** "2027-01-04" + "07:00" in `tz` -> Date (UTC instant). Returns null if invalid. */
export function zonedToUtc(date: string, time: string, tz: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
  if (Number.isNaN(guess)) return null;
  let result = guess - offsetMs(new Date(guess), tz);
  result = guess - offsetMs(new Date(result), tz);
  return new Date(result);
}

/** Date -> { date: "YYYY-MM-DD", time: "HH:mm" } in `tz`, for form inputs. */
export function toInputs(date: Date | string, tz: string) {
  const p = parts(new Date(date), tz);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
}

export function hourIn(tz: string, now = new Date()) {
  return parts(now, tz).hour;
}

/** Adds one period of `frequency` to `date`, in UTC. */
export function addPeriod(date: Date, frequency: string) {
  const d = new Date(date);
  if (frequency === "daily") d.setUTCDate(d.getUTCDate() + 1);
  else if (frequency === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  else if (frequency === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  else if (frequency === "quarterly") d.setUTCMonth(d.getUTCMonth() + 3);
  else if (frequency === "yearly") d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d;
}

/** Rolls a repeating check-in forward to the next occurrence after `now`. */
export function nextOccurrence(at: Date | string | null, frequency: string | null, now = new Date()): Date | null {
  if (!at) return null;
  let next = new Date(at);
  if (!frequency || frequency === "once") return next;
  // Bounded so a bad date can't loop forever.
  for (let i = 0; i < 5000 && next <= now; i++) next = addPeriod(next, frequency);
  return next;
}

export function daysUntil(date: Date, now = new Date()) {
  return Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
}
