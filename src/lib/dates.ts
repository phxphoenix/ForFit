const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_WEEK_RE = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Validates that a string is a recognized IANA timezone identifier (e.g. "Europe/Warsaw").
 */
export function validateIanaTimezone(tz: string): boolean {
  const trimmed = tz.trim();
  if (!trimmed) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 */
export function isValidIsoDateString(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function getDatePartsInTimezone(
  date: Date,
  timezone: string
): { year: number; month: number; day: number; hour: number; minute: number } {
  const safeTz = validateIanaTimezone(timezone) ? timezone : "Europe/Warsaw";
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
  };
}

/**
 * Returns the local calendar date string (YYYY-MM-DD) for a Date in the given IANA timezone.
 */
export function getLocalDateString(
  date: Date = new Date(),
  timezone = "Europe/Warsaw"
): string {
  const { year, month, day } = getDatePartsInTimezone(date, timezone);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Returns the local 24h time string (HH:MM) for a Date in the given IANA timezone.
 */
export function getLocalTimeString(
  date: Date = new Date(),
  timezone = "Europe/Warsaw"
): string {
  const { hour, minute } = getDatePartsInTimezone(date, timezone);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Returns day of week in the user's timezone as 0..6 where 0 = Monday, 6 = Sunday.
 */
export function getDayOfWeekMonZero(
  date: Date = new Date(),
  timezone = "Europe/Warsaw"
): number {
  const { year, month, day } = getDatePartsInTimezone(date, timezone);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (utcDay + 6) % 7;
}

function computeIsoWeekFromUtcDate(utcMidnight: Date): string {
  const working = new Date(utcMidnight.getTime());
  const dayNum = working.getUTCDay() || 7; // 1 (Mon) .. 7 (Sun)
  working.setUTCDate(working.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(working.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((working.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  );
  return `${working.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/**
 * Returns ISO-8601 week string (e.g. "2026-W49") based on the calendar date in `timezone`.
 */
export function getIsoWeekString(
  date: Date = new Date(),
  timezone = "Europe/Warsaw"
): string {
  const { year, month, day } = getDatePartsInTimezone(date, timezone);
  return computeIsoWeekFromUtcDate(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Returns the preceding ISO-8601 week string (handles 52- and 53-week years accurately).
 */
export function getPreviousIsoWeekString(isoWeek: string): string {
  const match = ISO_WEEK_RE.exec(isoWeek);
  if (!match) {
    throw new Error(`Invalid ISO week format: ${isoWeek}`);
  }
  const year = Number(match[1]);
  const week = Number(match[2]);

  // Jan 4 is always in ISO week 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4DayNum = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4.getTime());
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4DayNum - 1));

  const targetMonday = new Date(week1Monday.getTime());
  targetMonday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7 - 7);
  return computeIsoWeekFromUtcDate(targetMonday);
}

function parseMinutes(hhmm: string): number {
  const match = HHMM_RE.exec(hhmm);
  if (!match) {
    throw new Error(`Invalid HH:MM time string: ${hhmm}`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Checks whether `nowHHmm` falls inside [startHHmm, endHHmm), supporting overnight ranges like 22:00..07:30.
 */
export function isWithinQuietHours(
  nowHHmm: string,
  startHHmm: string,
  endHHmm: string
): boolean {
  const nowMin = parseMinutes(nowHHmm);
  const startMin = parseMinutes(startHHmm);
  const endMin = parseMinutes(endHHmm);

  if (startMin === endMin) {
    return false;
  }
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  // Overnight wrap (e.g. 22:00 -> 07:30)
  return nowMin >= startMin || nowMin < endMin;
}

/**
 * Shifts a YYYY-MM-DD calendar date by `deltaDays` without timezone drift.
 */
export function shiftLocalDateDays(localDate: string, deltaDays: number): string {
  const match = ISO_DATE_RE.exec(localDate);
  if (!match) {
    throw new Error(`Invalid YYYY-MM-DD date string: ${localDate}`);
  }
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays)
  );
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
