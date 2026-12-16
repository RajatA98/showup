import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  assignLibraryPhoto,
  backfillDays,
  judgeWeek,
  streakAfterMiss,
  timeZoneOrDefault,
  weekToJudge,
  type WeekCheckin,
} from "./week";

function overlapsJudgedWeek(now: Date, timeZone: string): boolean {
  const judged = weekToJudge(now, timeZone);
  return backfillDays(now, timeZone).some((day) => day >= judged.weekStart && day <= judged.weekEnd);
}

const CHICAGO = "America/Chicago";

function checkin(partial: Partial<WeekCheckin> & Pick<WeekCheckin, "day" | "type">): WeekCheckin {
  return {
    excuseStatus: null,
    excuseReason: null,
    excuseNote: null,
    ...partial,
  };
}

describe("library photo date", () => {
  const today = "2026-12-16";
  const open = ["2026-12-14", "2026-12-15"];

  it("counts a photo from today as today", () => {
    expect(assignLibraryPhoto({ type: "gym", captureDay: today, today, openDays: open })).toEqual({
      ok: true,
      day: today,
      backfilled: false,
    });
  });

  it("counts a photo from an earlier open day as a backfill", () => {
    expect(assignLibraryPhoto({ type: "gym", captureDay: "2026-12-15", today, openDays: open })).toEqual({
      ok: true,
      day: "2026-12-15",
      backfilled: true,
    });
  });

  it("refuses a photo from outside the open week", () => {
    const result = assignLibraryPhoto({ type: "gym", captureDay: "2026-12-01", today, openDays: open });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("Tue, Dec 1, 2026");
  });

  it("keeps an excuse on today", () => {
    const past = assignLibraryPhoto({ type: "excuse", captureDay: "2026-12-15", today, openDays: open });
    expect(past.ok).toBe(false);
    if (!past.ok) expect(past.message).toContain("gym photo");
    expect(assignLibraryPhoto({ type: "excuse", captureDay: today, today, openDays: open })).toEqual({
      ok: true,
      day: today,
      backfilled: false,
    });
  });

  it("uses America/Chicago when no timezone is stored", () => {
    expect(timeZoneOrDefault(null)).toBe(CHICAGO);
    expect(timeZoneOrDefault("Not/AZone")).toBe(CHICAGO);
    expect(timeZoneOrDefault("Pacific/Auckland")).toBe("Pacific/Auckland");
  });
});

describe("backfill window", () => {
  it("lets a Wednesday post Monday and Tuesday of this week", () => {
    const wednesday = new Date("2026-12-16T21:00:00Z");
    expect(backfillDays(wednesday, CHICAGO)).toEqual(["2026-12-14", "2026-12-15"]);
  });

  it("keeps the previous week open until Monday at 8:00am", () => {
    const before = new Date("2026-12-14T13:59:00Z");
    expect(backfillDays(before, CHICAGO)).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
    expect(weekToJudge(before, CHICAGO).weekStart).toBe("2026-11-30");
  });

  it("closes that week at Monday 8:00am and opens the new week", () => {
    const atCutoff = new Date("2026-12-14T14:00:00Z");
    expect(backfillDays(atCutoff, CHICAGO)).toEqual([]);
    expect(weekToJudge(atCutoff, CHICAGO)).toMatchObject({
      weekStart: "2026-12-07",
      weekEnd: "2026-12-13",
    });
  });

  it("follows daylight saving time instead of a fixed offset", () => {
    const before = weekToJudge(new Date("2026-07-06T12:59:00Z"), CHICAGO);
    const after = weekToJudge(new Date("2026-07-06T13:00:00Z"), CHICAGO);
    expect(before.weekStart).toBe("2026-06-22");
    expect(after.weekStart).toBe("2026-06-29");
    expect(after.weekEnd).toBe("2026-07-05");
  });
});

describe("monday close", () => {
  const days = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];

  it("is not a miss when every day is gym, rest, or an approved excuse", () => {
    const checkins = days.map((day, index) => {
      if (index === 0) return checkin({ day, type: "rest" });
      if (index === 1) return checkin({ day, type: "excuse", excuseStatus: "approved", excuseReason: "sick" });
      return checkin({ day, type: "gym" });
    });
    expect(judgeWeek({ days, memberSince: "2026-01-01", checkins })).toEqual({ missed: false });
  });

  it("is a no-show when a day is empty or the excuse is still pending", () => {
    expect(judgeWeek({
      days,
      memberSince: "2026-01-01",
      checkins: days.slice(1).map((day) => checkin({ day, type: "gym" })),
    })).toEqual({ missed: true, kind: "no_show" });

    expect(judgeWeek({
      days,
      memberSince: "2026-01-01",
      checkins: [
        checkin({ day: days[0], type: "excuse", excuseStatus: "pending", excuseReason: "sick" }),
        ...days.slice(1).map((day) => checkin({ day, type: "gym" })),
      ],
    })).toEqual({ missed: true, kind: "no_show" });
  });

  it("uses a rejected excuse when that is why a day does not count", () => {
    expect(judgeWeek({
      days,
      memberSince: "2026-01-01",
      checkins: [
        checkin({
          day: days[0],
          type: "excuse",
          excuseStatus: "rejected",
          excuseReason: "injured",
          excuseNote: "Wrist",
        }),
        ...days.slice(1).map((day) => checkin({ day, type: "gym" })),
      ],
    })).toEqual({ missed: true, kind: "rejected", reason: "injured", note: "Wrist" });
  });

  it("does not require days from before the member joined", () => {
    expect(judgeWeek({
      days,
      memberSince: "2026-12-13",
      checkins: [checkin({ day: "2026-12-13", type: "gym" })],
    })).toEqual({ missed: false });
    expect(judgeWeek({
      days,
      memberSince: "2026-12-20",
      checkins: [],
    })).toEqual({ missed: false });
  });

  it("keeps check-ins that already happened in the new week", () => {
    expect(streakAfterMiss(11, 1)).toEqual({ streak: 1, onWall: false, streakLost: 10 });
    expect(streakAfterMiss(10, 0)).toEqual({ streak: 0, onWall: true, streakLost: 10 });
  });
});

describe("one daily run at 14:00 UTC", () => {
  // Monday 14 Dec 2026, 14:00 UTC. Chicago is on standard time, so this is 8:00am there.
  const mondayRun = new Date("2026-12-14T14:00:00Z");
  const tuesdayRun = new Date("2026-12-15T14:00:00Z");

  it("closes Dec 7–13 in Chicago and shuts backfill for that week", () => {
    expect(weekToJudge(mondayRun, "America/Chicago")).toMatchObject({
      weekStart: "2026-12-07",
      weekEnd: "2026-12-13",
    });
    expect(backfillDays(mondayRun, "America/Chicago")).toEqual([]);
    expect(overlapsJudgedWeek(mondayRun, "America/Chicago")).toBe(false);
  });

  it("closes that same week for timezones east of Chicago on the Monday run", () => {
    for (const zone of ["America/New_York", "Europe/London", "Asia/Tokyo", "Pacific/Auckland"]) {
      expect(weekToJudge(mondayRun, zone).weekStart).toBe("2026-12-07");
      expect(overlapsJudgedWeek(mondayRun, zone)).toBe(false);
    }
  });

  it("leaves the week open west of Chicago until the next day's run", () => {
    // 14:00 UTC Monday is 6:00am in Los Angeles, before the 8:00am cutoff.
    expect(weekToJudge(mondayRun, "America/Los_Angeles").weekStart).toBe("2026-11-30");
    expect(backfillDays(mondayRun, "America/Los_Angeles")).toContain("2026-12-13");

    expect(weekToJudge(tuesdayRun, "America/Los_Angeles")).toMatchObject({
      weekStart: "2026-12-07",
      weekEnd: "2026-12-13",
    });
    expect(backfillDays(tuesdayRun, "America/Los_Angeles")).not.toContain("2026-12-13");
    expect(overlapsJudgedWeek(tuesdayRun, "America/Los_Angeles")).toBe(false);
  });
});

describe("vercel cron", () => {
  it("runs once a day, which is the Hobby plan limit", () => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8")) as {
      crons: { path: string; schedule: string }[];
    };
    expect(config.crons).toEqual([{ path: "/api/cron/close-week", schedule: "0 14 * * *" }]);
    const [, hour] = config.crons[0].schedule.split(" ");
    expect(hour).not.toBe("*");
    expect(hour).not.toMatch(/[,\-\/]/);
  });
});

describe("week close migration", () => {
  const sql = readFileSync("supabase/migrations/20261216050000_backfill_and_week_close.sql", "utf8").toLowerCase();

  it("stores the timezone, the backfill flag, and one card per member per week", () => {
    expect(sql).toContain("add column if not exists timezone text");
    expect(sql).toContain("add column if not exists backfilled boolean not null default false");
    expect(sql).toContain("add column if not exists week_start date");
    expect(sql).toContain("wall_cards_user_week_unique");
    expect(sql).toContain("unique (user_id, week_start)");
    expect(sql).toContain("create table if not exists public.week_closings");
    expect(sql).toContain("primary key (user_id, week_start)");
    expect(sql).toContain("enable row level security");
  });
});
