// Workouts sent by a watch or phone. Rules only: no database or network access.

import { createHash, randomBytes } from "node:crypto";
import { addDays, calendarDay, openWeekStart } from "./week";

export const MIN_SECONDS = 15 * 60;
export const MIN_WALK_SECONDS = 30 * 60;
export const MAX_PER_REQUEST = 50;
const MAX_SECONDS = 24 * 60 * 60;
const ACTIVITY_MAX = 40;

export const TRACKED_SOURCES = ["apple-health", "health-connect", "garmin"] as const;
export type TrackedSource = (typeof TRACKED_SOURCES)[number];

export interface TrackedWorkout {
  source: TrackedSource;
  activityType: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export type ParseResult = { ok: true; workouts: TrackedWorkout[] } | { ok: false; message: string };

// The offset is required. Without it the calendar day would be a guess.
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/;

function parseTime(value: unknown): number | null {
  if (typeof value !== "string" || !ISO_WITH_OFFSET.test(value.trim())) return null;
  // Date needs a colon in the offset; some senders leave it out.
  const time = Date.parse(value.trim().replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(time) ? null : time;
}

function parseOne(value: unknown): TrackedWorkout | string {
  if (!value || typeof value !== "object") return "Each workout must be an object.";
  const raw = value as Record<string, unknown>;
  const source = TRACKED_SOURCES.find((item) => item === raw.source);
  if (!source) return `source must be one of: ${TRACKED_SOURCES.join(", ")}.`;
  const activityType =
    typeof raw.activity_type === "string" ? raw.activity_type.trim().replace(/\s+/g, " ").slice(0, ACTIVITY_MAX) : "";
  if (!activityType) return "activity_type is required.";
  const start = parseTime(raw.started_at);
  const end = parseTime(raw.ended_at);
  if (start === null || end === null) return "started_at and ended_at must be ISO 8601 times with a UTC offset.";
  const durationSeconds = Math.round((end - start) / 1000);
  if (durationSeconds <= 0 || durationSeconds > MAX_SECONDS) return "ended_at must be after started_at, within 24 hours.";
  return {
    source,
    activityType,
    startedAt: new Date(start).toISOString(),
    endedAt: new Date(end).toISOString(),
    durationSeconds,
  };
}

/** Accepts one workout, or up to 50 under `workouts`. One bad entry rejects the request. */
export function parseWorkouts(body: unknown): ParseResult {
  if (!body || typeof body !== "object") return { ok: false, message: "Send a JSON object." };
  const list = "workouts" in body ? (body as { workouts: unknown }).workouts : [body];
  if (!Array.isArray(list) || list.length === 0) return { ok: false, message: "No workouts in the request." };
  if (list.length > MAX_PER_REQUEST) return { ok: false, message: `Send at most ${MAX_PER_REQUEST} workouts.` };
  const workouts: TrackedWorkout[] = [];
  for (const item of list) {
    const parsed = parseOne(item);
    if (typeof parsed === "string") return { ok: false, message: parsed };
    workouts.push(parsed);
  }
  return { ok: true, workouts };
}

/** 15 minutes counts. A walk needs 30. */
export function qualifies(workout: Pick<TrackedWorkout, "activityType" | "durationSeconds">): boolean {
  const minimum = /walk/i.test(workout.activityType) ? MIN_WALK_SECONDS : MIN_SECONDS;
  return workout.durationSeconds >= minimum;
}

/** The member's calendar day for a workout, when that week is still open. */
export function trackedDay(
  startedAt: string,
  now: Date,
  timeZone: string,
): { ok: true; day: string; backfilled: boolean } | { ok: false } {
  const start = new Date(startedAt);
  if (start > now) return { ok: false };
  const day = calendarDay(start, timeZone);
  const open = openWeekStart(now, timeZone);
  if (day < open || day > addDays(open, 7)) return { ok: false };
  return { ok: true, day, backfilled: day !== calendarDay(now, timeZone) };
}

export function makeToken(): string {
  return `showup_${randomBytes(32).toString("base64url")}`;
}

/** Tokens are 256 random bits, so a plain SHA-256 is enough to store. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** For example "Running, 40 min". */
export function workoutLabel(workout: Pick<TrackedWorkout, "activityType" | "durationSeconds">): string {
  return `${workout.activityType}, ${Math.floor(workout.durationSeconds / 60)} min`;
}
