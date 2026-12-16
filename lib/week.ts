// Week boundaries for backfill and the Monday wall close.
//
// A library photo taken today counts for today. One taken on an earlier open
// day of this week is a backfill for that day. The capture day itself is read
// in lib/photo-date.ts, the same way as a same-day library check-in.
// The week stays open until the next Monday at WEEK_CLOSE_HOUR.
// No stored timezone means America/Chicago, which is also the check-in day
// until a timezone is saved. Monday at that hour closes the previous Mon–Sun.

import { formatCaptureDay, libraryPhotoError } from "./photo-date";
import { weekStartOf } from "./rules";

export const DEFAULT_TIME_ZONE = "America/Chicago";
export const WEEK_CLOSE_HOUR = 8;

const WEEKDAY: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function validTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function timeZoneOrDefault(timeZone: string | null | undefined): string {
  if (timeZone && validTimeZone(timeZone)) return timeZone;
  return DEFAULT_TIME_ZONE;
}

export function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [year, month, date] = day.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, date));
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === date;
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Calendar day as YYYY-MM-DD in the given timezone. */
export function calendarDay(now: Date, timeZone: string): string {
  return zonedClock(now, timeZone).day;
}

interface ZonedClock {
  day: string;
  hour: number;
  /** 1 = Monday … 7 = Sunday. */
  weekday: number;
}

export function zonedClock(now: Date, timeZone: string): ZonedClock {
  const zone = timeZoneOrDefault(timeZone);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  let hour = Number(value("hour"));
  if (hour === 24) hour = 0;
  const weekday = WEEKDAY[value("weekday").slice(0, 3)] ?? 1;
  return { day: `${value("year")}-${value("month")}-${value("day")}`, hour, weekday };
}

/** Monday of the week that is still open for backfill. */
export function openWeekStart(now: Date, timeZone: string): string {
  const clock = zonedClock(now, timeZone);
  const monday = weekStartOf(clock.day);
  if (clock.weekday === 1 && clock.hour < WEEK_CLOSE_HOUR) return addDays(monday, -7);
  return monday;
}

/** Past days of the open week. Today is a normal check-in, not a backfill. */
export function backfillDays(now: Date, timeZone: string): string[] {
  const today = calendarDay(now, timeZone);
  const start = openWeekStart(now, timeZone);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(start, i);
    if (day < today) days.push(day);
  }
  return days;
}

/** The Mon–Sun week whose Monday 8:00 deadline is the most recent one that has passed. */
export function weekToJudge(now: Date, timeZone: string): { weekStart: string; weekEnd: string; days: string[] } {
  const clock = zonedClock(now, timeZone);
  const monday = weekStartOf(clock.day);
  const closeMonday = clock.weekday === 1 && clock.hour < WEEK_CLOSE_HOUR ? addDays(monday, -7) : monday;
  const weekStart = addDays(closeMonday, -7);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  return { weekStart, weekEnd: days[6], days };
}

export type PhotoSource = "camera" | "library";

/**
 * The photo's date chooses the day. Today stays a same-day check-in.
 * An earlier open day of this week is a gym backfill. Anything else is refused.
 */
export function assignLibraryPhoto(input: {
  type: "gym" | "rest" | "excuse";
  captureDay: string | null;
  today: string;
  openDays: string[];
}): { ok: true; day: string; backfilled: boolean } | { ok: false; message: string } {
  const day = input.captureDay && isRealDay(input.captureDay) ? input.captureDay : null;
  if (day === input.today) return { ok: true, day, backfilled: false };
  if (input.type === "gym" && day && input.openDays.includes(day)) {
    return { ok: true, day, backfilled: true };
  }
  if (input.type === "gym") {
    if (!day) {
      return { ok: false, message: "That photo has no date. Choose a photo taken today, or from a missed day this week." };
    }
    return {
      ok: false,
      message: `That photo is from ${formatCaptureDay(day)}. Choose a photo taken today, or from a missed day this week.`,
    };
  }
  if (day && input.openDays.includes(day)) {
    return { ok: false, message: "A missed day needs a gym photo from that day." };
  }
  return { ok: false, message: libraryPhotoError(day, input.today) ?? "That photo has no date. Choose a photo taken today." };
}

export interface WeekCheckin {
  day: string;
  type: "gym" | "rest" | "excuse";
  excuseStatus: "pending" | "approved" | "rejected" | null;
  excuseReason: "sick" | "injured" | null;
  excuseNote: string | null;
}

export type WeekJudgment =
  | { missed: false }
  | { missed: true; kind: "no_show" }
  | { missed: true; kind: "rejected"; reason: "sick" | "injured"; note: string };

function covers(checkin: WeekCheckin | undefined): boolean {
  if (!checkin) return false;
  if (checkin.type === "gym" || checkin.type === "rest") return true;
  return checkin.excuseStatus === "approved";
}

/**
 * A day counts when it has a gym check-in, a rest day, or an approved excuse.
 * Pending and rejected excuses do not. Days before the member joined are ignored.
 * One miss in the week is a miss. A rejected excuse, when one of the missed days
 * has one, supplies the card. Otherwise the card is a no-show.
 */
export function judgeWeek(input: {
  days: string[];
  memberSince: string;
  checkins: WeekCheckin[];
}): WeekJudgment {
  const required = input.days.filter((day) => day >= input.memberSince);
  if (required.length === 0) return { missed: false };
  const byDay = new Map(input.checkins.map((checkin) => [checkin.day, checkin]));
  const gaps = required.filter((day) => !covers(byDay.get(day)));
  if (gaps.length === 0) return { missed: false };
  const rejected = gaps
    .map((day) => byDay.get(day))
    .filter((checkin): checkin is WeekCheckin =>
      !!checkin && checkin.type === "excuse" && checkin.excuseStatus === "rejected",
    );
  const last = rejected[rejected.length - 1];
  if (last) {
    return {
      missed: true,
      kind: "rejected",
      reason: last.excuseReason === "injured" ? "injured" : "sick",
      note: last.excuseNote ?? "",
    };
  }
  return { missed: true, kind: "no_show" };
}

/**
 * A miss ends the streak the member carried out of that week.
 * Gym and rest check-ins already posted in the new week are counted again,
 * so a Monday check-in before 8:00 is not wiped when the week closes.
 */
export function streakAfterMiss(currentStreak: number, laterGymOrRest: number): {
  streak: number;
  onWall: boolean;
  streakLost: number;
} {
  const later = Math.max(0, laterGymOrRest);
  return {
    streak: later,
    onWall: later === 0,
    streakLost: Math.max(0, currentStreak - later),
  };
}
