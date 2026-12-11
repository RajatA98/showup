import { describe, expect, it } from "vitest";
import {
  applyCheckin,
  applyMiss,
  applyRuling,
  buildCard,
  cannedReport,
  restLeft,
  todayCentral,
  weekStartOf,
  type Member,
} from "./rules";

const MON = "2026-12-07";
const THU = "2026-12-10";
const SUN = "2026-12-13";
const NEXT_MON = "2026-12-14";

const base: Member = { streak: 9, restUsed: 0, weekStart: MON, onWall: false };

describe("weeks", () => {
  it("finds the Monday of a week", () => {
    expect(weekStartOf(THU)).toBe(MON);
    expect(weekStartOf(MON)).toBe(MON);
    expect(weekStartOf(SUN)).toBe(MON);
    expect(weekStartOf(NEXT_MON)).toBe(NEXT_MON);
  });

  it("uses US Central time for today", () => {
    // 04:30 UTC on Dec 11 is still Dec 10 in Austin.
    expect(todayCentral(new Date("2026-12-11T04:30:00Z"))).toBe("2026-12-10");
  });
});

describe("check-in", () => {
  it("gym adds 1 to the streak", () => {
    const r = applyCheckin(base, "gym", THU);
    expect(r.ok && r.member.streak).toBe(10);
  });

  it("rest adds 1 to the streak and uses a rest day", () => {
    const r = applyCheckin(base, "rest", THU);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.member.streak).toBe(10);
      expect(restLeft(r.member, THU)).toBe(1);
    }
  });

  it("refuses rest when both rest days are used", () => {
    const r = applyCheckin({ ...base, restUsed: 2 }, "rest", THU);
    expect(r).toEqual({ ok: false, reason: "no_rest_left" });
  });

  it("gives 2 rest days back on Monday", () => {
    const tired = { ...base, restUsed: 2 };
    expect(restLeft(tired, SUN)).toBe(0);
    expect(restLeft(tired, NEXT_MON)).toBe(2);
    expect(applyCheckin(tired, "rest", NEXT_MON).ok).toBe(true);
  });

  it("an excuse changes nothing until it is ruled on", () => {
    const r = applyCheckin(base, "excuse", THU);
    expect(r.ok && r.member.streak).toBe(9);
  });

  it("gym takes a member off the wall", () => {
    const r = applyCheckin({ ...base, streak: 0, onWall: true }, "gym", THU);
    expect(r.ok && r.member.onWall).toBe(false);
    expect(r.ok && r.member.streak).toBe(1);
  });
});

describe("rulings and misses", () => {
  it("approve keeps the streak without adding to it", () => {
    const r = applyRuling(base, "approve");
    expect(r.miss).toBe(false);
    expect(r.member.streak).toBe(9);
    expect(r.member.onWall).toBe(false);
  });

  it("reject is a miss", () => {
    const r = applyRuling(base, "reject");
    expect(r.miss).toBe(true);
    expect(r.streakLost).toBe(9);
    expect(r.member.streak).toBe(0);
    expect(r.member.onWall).toBe(true);
  });

  it("a no-show resets the streak and reports what was lost", () => {
    const r = applyMiss({ ...base, streak: 31 });
    expect(r.streakLost).toBe(31);
    expect(r.member.streak).toBe(0);
  });
});

describe("wall of shame card", () => {
  it("a no-show card reads None, None, No-show", () => {
    const c = buildCard({ name: "Priya", streakLost: 31, kind: "no_show" });
    expect(c).toMatchObject({
      name: "Priya",
      streakLost: 31,
      excuse: "None",
      evidence: "None",
      ruling: "No-show",
    });
    expect(c.report.length).toBeGreaterThan(20);
  });

  it("a rejected excuse card carries the reason and the note", () => {
    const c = buildCard({
      name: "Marcus",
      streakLost: 9,
      kind: "rejected",
      reason: "sick",
      note: "Thermometer, 98.6",
    });
    expect(c).toMatchObject({
      excuse: "Sick",
      evidence: "Thermometer, 98.6",
      ruling: "Rejected",
    });
  });

  it("caps the name at 20 characters and the note at 80", () => {
    const c = buildCard({
      name: "A".repeat(50),
      streakLost: 1,
      kind: "rejected",
      reason: "injured",
      note: "n".repeat(200),
    });
    expect(c.name.length).toBe(20);
    expect(c.evidence.length).toBe(80);
  });

  it("pre-written reports never use a pronoun or an exclamation mark", () => {
    for (let pick = 0; pick < 6; pick++) {
      for (const kind of ["no_show", "rejected"] as const) {
        const text = cannedReport({ name: "Sam", kind, reason: "sick", streakLost: 4, pick });
        expect(text).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
        expect(text).not.toContain("!");
        expect(text).toContain("Sam");
      }
    }
  });
});
