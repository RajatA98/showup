import { describe, expect, it } from "vitest";
import { safeNextPath } from "./auth-redirect";

describe("safeNextPath", () => {
  it("defaults to check-in", () => {
    expect(safeNextPath(null)).toBe("/checkin");
    expect(safeNextPath("")).toBe("/checkin");
    expect(safeNextPath("https://evil.example")).toBe("/checkin");
    expect(safeNextPath("//evil.example")).toBe("/checkin");
    expect(safeNextPath("/\\evil.example")).toBe("/checkin");
  });

  it("sends the signed-in home to friends", () => {
    expect(safeNextPath("/")).toBe("/friends");
  });

  it("keeps in-app product paths, including an invite return", () => {
    expect(safeNextPath("/friends")).toBe("/friends");
    expect(safeNextPath("/workouts")).toBe("/workouts");
    expect(safeNextPath("/wall")).toBe("/wall");
    expect(safeNextPath("/checkin")).toBe("/checkin");
    expect(safeNextPath("/settings")).toBe("/settings");
    expect(safeNextPath("/join/abc")).toBe("/join/abc");
    expect(safeNextPath("/friends/123?all=1")).toBe("/friends/123?all=1");
  });

  it("does not send people back to auth pages or the removed demo", () => {
    expect(safeNextPath("/login")).toBe("/checkin");
    expect(safeNextPath("/signup")).toBe("/checkin");
    expect(safeNextPath("/login?next=/friends")).toBe("/checkin");
    expect(safeNextPath("/demo")).toBe("/checkin");
    expect(safeNextPath("/demo/board")).toBe("/checkin");
  });
});
