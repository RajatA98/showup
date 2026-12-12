import type { WallCardData } from "./rules";

const MARCUS_REPORT =
  "Filed for sick leave at a normal temperature. Folded on day 9. Not ready for day 10.";

const MARCUS_CARD: WallCardData = {
  name: "Marcus",
  streakLost: 9,
  excuse: "Sick",
  evidence: "Thermometer, 98.6",
  ruling: "Rejected",
  report: MARCUS_REPORT,
};

const PRIYA_CARD: WallCardData = {
  name: "Priya",
  streakLost: 31,
  excuse: "None",
  evidence: "None",
  ruling: "No-show",
  report:
    "Priya did not report. No explanation offered. The work continued without Priya.",
};

/** Fallback cards so the Wall of Shame is never empty before real rulings exist. */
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
