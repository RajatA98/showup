import { describe, expect, it } from "vitest";
import { activeTab } from "./nav";

describe("activeTab", () => {
  it("lights the tab for each main page", () => {
    expect(activeTab("/workouts")).toBe("workouts");
    expect(activeTab("/friends")).toBe("friends");
    expect(activeTab("/wall")).toBe("wall");
    expect(activeTab("/settings")).toBe("settings");
    expect(activeTab("/checkin")).toBe("checkin");
  });

  it("keeps Friends lit inside a group and on an invite", () => {
    expect(activeTab("/friends/abc-123")).toBe("friends");
    expect(activeTab("/join/ABC123")).toBe("friends");
  });

  it("hides the bar on sign-in, sign-up and unknown pages", () => {
    expect(activeTab("/login")).toBeNull();
    expect(activeTab("/signup")).toBeNull();
    expect(activeTab("/")).toBeNull();
    expect(activeTab("/wallpaper")).toBeNull();
  });
});
