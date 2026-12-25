import { describe, expect, it } from "vitest";
import { hashToken, makeToken, parseWorkouts, qualifies, trackedDay } from "./tracked";

const run = {
  source: "apple-health",
  activity_type: "Running",
  started_at: "2026-12-23T23:30:00-06:00",
  ended_at: "2026-12-24T00:10:00-06:00",
};

describe("parseWorkouts", () => {
  it("reads one workout and works out its length from start and end", () => {
    const result = parseWorkouts(run);
    expect(result).toEqual({
      ok: true,
      workouts: [{
        source: "apple-health",
        activityType: "Running",
        startedAt: "2026-12-24T05:30:00.000Z",
        endedAt: "2026-12-24T06:10:00.000Z",
        durationSeconds: 2400,
      }],
    });
  });

  it("reads a list under workouts", () => {
    const result = parseWorkouts({ workouts: [run, { ...run, started_at: "2026-12-22T10:00:00Z", ended_at: "2026-12-22T11:00:00Z" }] });
    expect(result.ok && result.workouts.length).toBe(2);
  });

  it("rejects a time with no UTC offset, because the day would be a guess", () => {
    expect(parseWorkouts({ ...run, started_at: "2026-12-23T23:30:00" }).ok).toBe(false);
  });

  it.each([
    ["end before start", { ...run, ended_at: "2026-12-23T22:00:00-06:00" }],
    ["longer than 24 hours", { ...run, ended_at: "2026-12-25T23:30:00-06:00" }],
    ["unknown source", { ...run, source: "strava" }],
    ["no activity type", { ...run, activity_type: " " }],
    ["not an object", "run"],
    ["empty list", { workouts: [] }],
  ])("rejects %s", (_name, body) => {
    expect(parseWorkouts(body).ok).toBe(false);
  });

  it("rejects more than 50 workouts in one request", () => {
    expect(parseWorkouts({ workouts: Array(51).fill(run) }).ok).toBe(false);
  });
});

describe("qualifies", () => {
  it.each([
    ["Running", 15 * 60, true],
    ["Running", 15 * 60 - 1, false],
    ["Walking", 29 * 60, false],
    ["Walking", 30 * 60, true],
    ["Outdoor Walk", 20 * 60, false],
  ])("%s for %i seconds: %s", (activityType, durationSeconds, expected) => {
    expect(qualifies({ activityType, durationSeconds })).toBe(expected);
  });
});

describe("trackedDay", () => {
  const now = new Date("2026-12-24T18:00:00Z"); // Thursday noon in Chicago

  it("uses the start time on the member's own clock", () => {
    expect(trackedDay("2026-12-24T05:30:00.000Z", now, "America/Chicago")).toEqual({
      ok: true, day: "2026-12-23", backfilled: true,
    });
  });

  it("is not backfilled when it is today", () => {
    expect(trackedDay("2026-12-24T13:00:00.000Z", now, "America/Chicago")).toEqual({
      ok: true, day: "2026-12-24", backfilled: false,
    });
  });

  it("refuses a day from an earlier week", () => {
    expect(trackedDay("2026-12-20T18:00:00.000Z", now, "America/Chicago").ok).toBe(false);
  });

  it("refuses a workout that has not happened", () => {
    expect(trackedDay("2026-12-24T19:00:00.000Z", now, "America/Chicago").ok).toBe(false);
  });

  it("accepts last week until Monday 8:00am, when that week closes", () => {
    const sunday = "2026-12-20T20:00:00.000Z";
    expect(trackedDay(sunday, new Date("2026-12-21T13:59:00Z"), "America/Chicago").ok).toBe(true);
    expect(trackedDay(sunday, new Date("2026-12-21T14:01:00Z"), "America/Chicago").ok).toBe(false);
  });
});

describe("tokens", () => {
  it("makes long tokens that differ, with a recognisable start", () => {
    const a = makeToken();
    expect(a).toMatch(/^showup_[A-Za-z0-9_-]{43}$/);
    expect(makeToken()).not.toBe(a);
  });

  it("stores a one-way SHA-256 hash, never the token", () => {
    expect(hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
