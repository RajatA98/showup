import type { ExcuseReason, Member, WallCardData } from "./rules";

export const MARCUS_REPORT =
  "Filed for sick leave at a normal temperature. Folded on day 9. Not ready for day 10.";

export const MARCUS_CARD: WallCardData = {
  name: "Marcus",
  streakLost: 9,
  excuse: "Sick",
  evidence: "Thermometer, 98.6",
  ruling: "Rejected",
  report: MARCUS_REPORT,
};

export const PRIYA_CARD: WallCardData = {
  name: "Priya",
  streakLost: 31,
  excuse: "None",
  evidence: "None",
  ruling: "No-show",
  report:
    "Priya did not report. No explanation offered. The work continued without Priya.",
};

export const SEEDED_WALL: WallCardData[] = [
  MARCUS_CARD,
  PRIYA_CARD,
  {
    name: "Tomas",
    streakLost: 4,
    excuse: "None",
    evidence: "None",
    ruling: "No-show",
    report:
      "Streak ended by choice. Availability is a skill. Tomas does not have it yet.",
  },
  {
    name: "Jules",
    streakLost: 17,
    excuse: "Injured",
    evidence: "Sore calf, iced it",
    ruling: "Rejected",
    report:
      "Jules claimed injured. The group reviewed the file and was not moved. The streak is gone.",
  },
];

export type BoardStatus = "checked_in" | "resting" | "pending" | "none";

export interface DemoExcuse {
  reason: ExcuseReason;
  note: string;
  photoUrl?: string;
}

export interface DemoMember {
  id: "you" | "dre" | "marcus";
  name: string;
  isYou?: boolean;
  member: Member;
  status: BoardStatus;
  excuse?: DemoExcuse;
}

/** A fixed Monday so the demo week never rolls over mid-demo. */
export const DEMO_TODAY = "2026-12-09";
export const DEMO_WEEK = "2026-12-07";

export const DEMO_GROUP_NAME = "The crew";

export const DEMO_BOARD: DemoMember[] = [
  {
    id: "you",
    name: "You",
    isYou: true,
    member: { streak: 12, restUsed: 1, weekStart: DEMO_WEEK, onWall: false },
    status: "checked_in",
  },
  {
    id: "dre",
    name: "Dre",
    member: { streak: 12, restUsed: 0, weekStart: DEMO_WEEK, onWall: false },
    status: "checked_in",
  },
  {
    id: "marcus",
    name: "Marcus",
    member: { streak: 9, restUsed: 0, weekStart: DEMO_WEEK, onWall: false },
    status: "pending",
    excuse: {
      reason: "sick",
      note: "Thermometer, 98.6",
      photoUrl: "/demo/thermometer.svg",
    },
  },
];
