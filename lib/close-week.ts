import "server-only";

import { revalidatePath } from "next/cache";
import { buildCard } from "./rules";
import { writeReport } from "./report";
import { createAdminClient } from "./supabase/server";
import {
  calendarDay,
  judgeWeek,
  streakAfterMiss,
  timeZoneOrDefault,
  weekToJudge,
  type WeekCheckin,
} from "./week";

export interface CloseWeekResult {
  judged: number;
  missed: number;
  failed: number;
}

interface ProfileRow {
  id: string;
  display_name: string;
  streak: number;
  rest_used: number;
  week_start: string;
  on_wall: boolean;
  timezone: string | null;
  created_at: string;
}

interface CheckinRow {
  user_id: string;
  day: string;
  type: "gym" | "rest" | "excuse";
  excuse_status: "pending" | "approved" | "rejected" | null;
  excuse_reason: "sick" | "injured" | null;
  excuse_note: string | null;
}

interface ClosingRow {
  user_id: string;
  week_start: string;
}

type Admin = ReturnType<typeof createAdminClient>;

const PAGE = 1000;

async function eachPage<T>(
  load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await load(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

function keyOf(userId: string, weekStart: string): string {
  return `${userId}:${weekStart}`;
}

async function pool<T>(items: T[], limit: number, run: (item: T) => Promise<void>): Promise<void> {
  if (items.length === 0) return;
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      await run(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}

/**
 * Close the previous Mon–Sun for every member whose local Monday 8:00am has passed.
 * Safe to run more than once. A week_closings row means that week was already decided.
 * wall_cards has a unique (user_id, week_start), so a second card cannot land.
 */
export async function closeWeeks(now: Date = new Date()): Promise<CloseWeekResult> {
  const admin = createAdminClient();
  const profiles = await eachPage<ProfileRow>((from, to) =>
    admin
      .from("profiles")
      .select("id, display_name, streak, rest_used, week_start, on_wall, timezone, created_at")
      .order("id", { ascending: true })
      .range(from, to),
  );

  const due = profiles.flatMap((profile) => {
    const timeZone = timeZoneOrDefault(profile.timezone);
    const week = weekToJudge(now, timeZone);
    const created = new Date(profile.created_at);
    const memberSince = Number.isNaN(created.getTime()) ? week.weekStart : calendarDay(created, timeZone);
    if (memberSince > week.weekEnd) return [];
    return [{ profile, week, memberSince, today: calendarDay(now, timeZone) }];
  });
  if (due.length === 0) return { judged: 0, missed: 0, failed: 0 };

  const userIds = due.map((item) => item.profile.id);
  const weekStarts = [...new Set(due.map((item) => item.week.weekStart))];
  let minDay = due[0].week.weekStart;
  let maxDay = due[0].today;
  for (const item of due) {
    if (item.week.weekStart < minDay) minDay = item.week.weekStart;
    if (item.today > maxDay) maxDay = item.today;
  }

  const [closings, checkins] = await Promise.all([
    eachPage<ClosingRow>((from, to) =>
      admin
        .from("week_closings")
        .select("user_id, week_start")
        .in("user_id", userIds)
        .in("week_start", weekStarts)
        .order("user_id", { ascending: true })
        .order("week_start", { ascending: true })
        .range(from, to),
    ),
    eachPage<CheckinRow>((from, to) =>
      admin
        .from("checkins")
        .select("user_id, day, type, excuse_status, excuse_reason, excuse_note")
        .in("user_id", userIds)
        .gte("day", minDay)
        .lte("day", maxDay)
        .order("user_id", { ascending: true })
        .order("day", { ascending: true })
        .range(from, to),
    ),
  ]);

  const closed = new Set(closings.map((row) => keyOf(row.user_id, row.week_start)));
  const checkinsByUser = new Map<string, CheckinRow[]>();
  for (const row of checkins) {
    const list = checkinsByUser.get(row.user_id);
    if (list) list.push(row);
    else checkinsByUser.set(row.user_id, [row]);
  }

  const pending = due.filter((item) => !closed.has(keyOf(item.profile.id, item.week.weekStart)));
  const clean: { user_id: string; week_start: string; missed: boolean }[] = [];
  const misses: typeof pending = [];

  for (const item of pending) {
    const rows = checkinsByUser.get(item.profile.id) ?? [];
    const judgment = judgeWeek({
      days: item.week.days,
      memberSince: item.memberSince,
      checkins: rows.map(toWeekCheckin),
    });
    if (!judgment.missed) clean.push({ user_id: item.profile.id, week_start: item.week.weekStart, missed: false });
    else misses.push(item);
  }

  if (clean.length > 0) {
    const { error } = await admin.from("week_closings").upsert(clean, {
      onConflict: "user_id,week_start",
      ignoreDuplicates: true,
    });
    if (error) throw new Error(error.message);
  }

  let missed = 0;
  let failed = 0;
  await pool(misses, 4, async (item) => {
    try {
      const posted = await postMiss(admin, item, checkinsByUser.get(item.profile.id) ?? []);
      if (posted) missed += 1;
      else failed += 1;
    } catch {
      failed += 1;
    }
  });

  if (missed > 0) {
    revalidatePath("/wall");
    revalidatePath("/friends", "layout");
    revalidatePath("/checkin");
  }

  return { judged: clean.length + missed, missed, failed };
}

function toWeekCheckin(row: CheckinRow): WeekCheckin {
  return {
    day: row.day,
    type: row.type,
    excuseStatus: row.excuse_status,
    excuseReason: row.excuse_reason,
    excuseNote: row.excuse_note,
  };
}

async function postMiss(
  admin: Admin,
  item: {
    profile: ProfileRow;
    week: { weekStart: string; weekEnd: string; days: string[] };
    memberSince: string;
  },
  rows: CheckinRow[],
): Promise<boolean> {
  const judgment = judgeWeek({
    days: item.week.days,
    memberSince: item.memberSince,
    checkins: rows.map(toWeekCheckin),
  });
  if (!judgment.missed) return false;

  const later = rows.filter(
    (row) => row.day > item.week.weekEnd && (row.type === "gym" || row.type === "rest"),
  ).length;
  const next = streakAfterMiss(item.profile.streak, later);
  const report = await writeReport({
    name: item.profile.display_name,
    kind: judgment.kind,
    streakLost: next.streakLost,
  });
  const card = buildCard({
    name: item.profile.display_name,
    streakLost: next.streakLost,
    kind: judgment.kind,
    report,
  });

  const { error: insertError } = await admin.from("wall_cards").insert({
    user_id: item.profile.id,
    display_name: card.name,
    day: item.week.weekEnd,
    week_start: item.week.weekStart,
    streak_lost: card.streakLost,
    excuse: card.excuse,
    evidence: card.evidence,
    ruling: card.ruling,
    report_text: card.report,
  });
  if (insertError && insertError.code !== "23505") return false;

  // Only when the streak is still the one judged. A check-in that landed while the
  // report was being written leaves the week open, and the next run settles it.
  const { data: updated, error: updateError } = await admin
    .from("profiles")
    .update({ streak: next.streak, on_wall: next.onWall })
    .eq("id", item.profile.id)
    .eq("streak", item.profile.streak)
    .select("id");
  if (updateError || !updated?.length) return false;

  const { error: closingError } = await admin.from("week_closings").upsert(
    { user_id: item.profile.id, week_start: item.week.weekStart, missed: true },
    { onConflict: "user_id,week_start", ignoreDuplicates: true },
  );
  return !closingError;
}
