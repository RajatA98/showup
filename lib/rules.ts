// The rules of Showup. Pure functions for streaks, rest days, and Wall of Shame cards.

export const REST_PER_WEEK = 2;
export const NAME_MAX = 20;
export const NOTE_MAX = 80;

export type CheckinType = "gym" | "rest" | "excuse";
export type ExcuseReason = "sick" | "injured";
export type Verdict = "approve" | "reject";

export interface Member {
  streak: number;
  restUsed: number;
  /** ISO date (YYYY-MM-DD) of the Monday that restUsed belongs to. */
  weekStart: string;
  onWall: boolean;
}

export interface WallCardData {
  name: string;
  streakLost: number;
  excuse: string;
  evidence: string;
  ruling: string;
  report: string;
}

/** Today's date in US Central time, as YYYY-MM-DD. */
export function todayCentral(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** The Monday of the week that contains the given day. */
export function weekStartOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const dow = d.getUTCDay(); // 0 = Sunday
  const back = dow === 0 ? 6 : dow - 1;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** Resets the rest count when a new week has started. */
export function normalizeWeek(m: Member, today: string): Member {
  const ws = weekStartOf(today);
  return m.weekStart === ws ? m : { ...m, restUsed: 0, weekStart: ws };
}

export function restLeft(m: Member, today: string): number {
  return Math.max(0, REST_PER_WEEK - normalizeWeek(m, today).restUsed);
}

export type CheckinResult =
  | { ok: true; member: Member }
  | { ok: false; reason: "no_rest_left" };

/**
 * Gym and Rest add 1 to the streak and take the member off the wall.
 * Excuse changes nothing until someone rules on it.
 */
export function applyCheckin(
  member: Member,
  type: CheckinType,
  today: string,
): CheckinResult {
  const m = normalizeWeek(member, today);
  if (type === "gym") {
    return { ok: true, member: { ...m, streak: m.streak + 1, onWall: false } };
  }
  if (type === "rest") {
    if (m.restUsed >= REST_PER_WEEK) return { ok: false, reason: "no_rest_left" };
    return {
      ok: true,
      member: {
        ...m,
        streak: m.streak + 1,
        restUsed: m.restUsed + 1,
        onWall: false,
      },
    };
  }
  return { ok: true, member: m };
}

/** A miss: streak to 0 and onto the Wall of Shame. */
export function applyMiss(m: Member): { member: Member; streakLost: number } {
  return { member: { ...m, streak: 0, onWall: true }, streakLost: m.streak };
}

/** Approve keeps the streak as it is. Reject is a miss. */
export function applyRuling(
  m: Member,
  verdict: Verdict,
): { member: Member; miss: boolean; streakLost: number } {
  if (verdict === "approve") return { member: m, miss: false, streakLost: 0 };
  const r = applyMiss(m);
  return { member: r.member, miss: true, streakLost: r.streakLost };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function clip(s: string, max: number): string {
  return s.trim().slice(0, max);
}

const NO_SHOW_REPORTS = [
  (n: string) =>
    `${n} did not report. No explanation offered. The work continued without ${n}.`,
  (n: string) =>
    `Streak ended by choice. Availability is a skill. ${n} does not have it yet.`,
  (n: string) =>
    `${n} was expected. ${n} was not seen. Attendance is the first test and it was failed.`,
];

const REJECTED_REPORTS = [
  (n: string, reason: string, lost: number) =>
    `${n} filed for ${reason} leave. The evidence did not hold. Folded on day ${lost}. Not ready for day ${lost + 1}.`,
  (n: string, reason: string) =>
    `${n} claimed ${reason}. The group reviewed the file and was not moved. The streak is gone.`,
];

/** A pre-written report, so a card can always post. Never uses a pronoun. */
export function cannedReport(input: {
  name: string;
  kind: "no_show" | "rejected";
  reason?: ExcuseReason;
  streakLost: number;
  pick?: number;
}): string {
  const pick = input.pick ?? 0;
  if (input.kind === "no_show") {
    return NO_SHOW_REPORTS[pick % NO_SHOW_REPORTS.length](input.name);
  }
  return REJECTED_REPORTS[pick % REJECTED_REPORTS.length](
    input.name,
    input.reason ?? "sick",
    input.streakLost,
  );
}

/** The content of a Wall of Shame card. */
export function buildCard(input: {
  name: string;
  streakLost: number;
  kind: "no_show" | "rejected";
  reason?: ExcuseReason;
  note?: string;
  report?: string;
  pick?: number;
}): WallCardData {
  const name = clip(input.name, NAME_MAX);
  const base = { name, streakLost: input.streakLost };
  const report =
    input.report ??
    cannedReport({
      name,
      kind: input.kind,
      reason: input.reason,
      streakLost: input.streakLost,
      pick: input.pick,
    });
  if (input.kind === "no_show") {
    return { ...base, excuse: "None", evidence: "None", ruling: "No-show", report };
  }
  return {
    ...base,
    excuse: capitalize(input.reason ?? "sick"),
    evidence: clip(input.note ?? "", NOTE_MAX) || "None",
    ruling: "Rejected",
    report,
  };
}

export function daysLabel(n: number): string {
  return n === 1 ? "1 day" : `${n} days`;
}
