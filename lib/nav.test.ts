import { describe, expect, it } from "vitest";
import {
  activeTab,
  clamp,
  clampDropletDeform,
  dropletDeform,
  hitTestNavStrip,
  navHrefForSlot,
  navPillOffsetForTab,
  navPillTravel,
  navTabIndexAt,
  rubberBand,
  type NavStripMetrics,
  type NavStripRect,
} from "./nav";

const RECT: NavStripRect = { left: 20, width: 360 };
const METRICS: NavStripMetrics = { paddingX: 6, tabWidth: 70, plusColumn: 68 };

/** Viewport X at the centre of a laid-out tab, skipping the check-in column. */
function tabCentre(slot: 0 | 1 | 2 | 3): number {
  const left =
    RECT.left +
    METRICS.paddingX +
    slot * METRICS.tabWidth +
    (slot >= 2 ? METRICS.plusColumn : 0);
  return left + METRICS.tabWidth / 2;
}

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

describe("nav pill rest positions", () => {
  it("parks the pill on each tab, skipping the check-in column", () => {
    expect(navPillOffsetForTab(0, METRICS)).toBe(0);
    expect(navPillOffsetForTab(1, METRICS)).toBe(70);
    expect(navPillOffsetForTab(2, METRICS)).toBe(208);
    expect(navPillOffsetForTab(3, METRICS)).toBe(278);
  });

  it("clamps a wild index onto the first or last tab", () => {
    expect(navPillOffsetForTab(-4, METRICS)).toBe(0);
    expect(navPillOffsetForTab(9, METRICS)).toBe(278);
    expect(navHrefForSlot(-1)).toBe("/workouts");
    expect(navHrefForSlot(8)).toBe("/settings");
  });

  it("returns a zero offset when the tab has no width", () => {
    expect(navPillOffsetForTab(2, { ...METRICS, tabWidth: 0 })).toBe(0);
    expect(navPillTravel({ ...METRICS, tabWidth: 0 })).toEqual({ min: 0, max: 0 });
  });
});

describe("navTabIndexAt", () => {
  it("maps each tab bucket, including the edges of the strip", () => {
    expect(navTabIndexAt(RECT.left, RECT, METRICS)).toBe(0);
    expect(navTabIndexAt(tabCentre(0), RECT, METRICS)).toBe(0);
    expect(navTabIndexAt(tabCentre(1), RECT, METRICS)).toBe(1);
    expect(navTabIndexAt(tabCentre(2), RECT, METRICS)).toBe(2);
    expect(navTabIndexAt(tabCentre(3), RECT, METRICS)).toBe(3);
    expect(navTabIndexAt(RECT.left + RECT.width, RECT, METRICS)).toBe(3);
  });

  it("splits the check-in column to the nearer tab", () => {
    const plusLeft = RECT.left + METRICS.paddingX + METRICS.tabWidth * 2;
    expect(navTabIndexAt(plusLeft + 8, RECT, METRICS)).toBe(1);
    expect(navTabIndexAt(plusLeft + METRICS.plusColumn - 8, RECT, METRICS)).toBe(2);
  });

  it("clamps pointers past either end of the bar", () => {
    expect(navTabIndexAt(RECT.left - 80, RECT, METRICS)).toBe(0);
    expect(navTabIndexAt(RECT.left + RECT.width + 80, RECT, METRICS)).toBe(3);
  });

  it("guards a zero-width strip", () => {
    expect(navTabIndexAt(40, { left: 0, width: 0 }, METRICS)).toBe(0);
    expect(navTabIndexAt(40, RECT, { ...METRICS, tabWidth: 0 })).toBe(0);
  });
});

describe("hitTestNavStrip", () => {
  it("centres the pill under the thumb on each tab", () => {
    expect(hitTestNavStrip(tabCentre(0), RECT, METRICS)).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(tabCentre(1), RECT, METRICS)).toEqual({ index: 1, offset: 70 });
    expect(hitTestNavStrip(tabCentre(2), RECT, METRICS)).toEqual({ index: 2, offset: 208 });
    expect(hitTestNavStrip(tabCentre(3), RECT, METRICS)).toEqual({ index: 3, offset: 278 });
  });

  it("moves the pill continuously between tabs, including across check-in", () => {
    const midFriendsWall = (tabCentre(1) + tabCentre(2)) / 2;
    const hit = hitTestNavStrip(midFriendsWall, RECT, METRICS);
    expect(hit.offset).toBeGreaterThan(70);
    expect(hit.offset).toBeLessThan(208);
    expect(hit.offset).toBeCloseTo(139, 5);

    const a = hitTestNavStrip(tabCentre(0) + 10, RECT, METRICS);
    const b = hitTestNavStrip(tabCentre(0) + 11, RECT, METRICS);
    expect(b.offset - a.offset).toBeCloseTo(1, 5);
  });

  it("rubber-bands past the ends instead of jumping", () => {
    const { min, max } = navPillTravel(METRICS);
    const left = hitTestNavStrip(RECT.left - 40, RECT, METRICS);
    const right = hitTestNavStrip(RECT.left + RECT.width + 40, RECT, METRICS);
    expect(left.index).toBe(0);
    expect(left.offset).toBeLessThan(min);
    expect(left.offset).toBeGreaterThan(min - METRICS.tabWidth);
    expect(right.index).toBe(3);
    expect(right.offset).toBeGreaterThan(max);
    expect(right.offset).toBeLessThan(max + METRICS.tabWidth);
  });

  it("guards a zero-width strip and a missing pointer", () => {
    expect(hitTestNavStrip(40, { left: 0, width: 0 }, METRICS)).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(40, RECT, { ...METRICS, tabWidth: 0 })).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(Number.NaN, RECT, METRICS)).toEqual({ index: 0, offset: 0 });
  });
});

describe("rubberBand and clamp", () => {
  it("leaves values inside the range alone", () => {
    expect(rubberBand(12, 0, 100, 70)).toBe(12);
    expect(clamp(12, 0, 100)).toBe(12);
  });

  it("compresses overflow and clamps hard limits", () => {
    expect(rubberBand(-30, 0, 100, 70)).toBeLessThan(0);
    expect(rubberBand(140, 0, 100, 70)).toBeGreaterThan(100);
    expect(clamp(-4, 0, 10)).toBe(0);
    expect(clamp(18, 0, 10)).toBe(10);
    expect(clamp(Number.NaN, 2, 8)).toBe(2);
  });

  it("falls back to a hard clamp when the rubber dimension is empty", () => {
    expect(rubberBand(-12, 0, 50, 0)).toBe(0);
    expect(rubberBand(80, 0, 50, 0)).toBe(50);
  });
});

describe("droplet squash and stretch", () => {
  it("stays round when the thumb is still", () => {
    expect(dropletDeform(0)).toEqual({ scaleX: 1, scaleY: 1 });
  });

  it("stretches with speed in either direction and stays clamped", () => {
    const slow = dropletDeform(200);
    const fast = dropletDeform(1200);
    const reverse = dropletDeform(-1200);
    const wild = dropletDeform(50_000);

    expect(slow.scaleX).toBeGreaterThan(1);
    expect(slow.scaleY).toBeLessThan(1);
    expect(fast.scaleX).toBeGreaterThan(slow.scaleX);
    expect(fast.scaleY).toBeLessThan(slow.scaleY);
    expect(reverse).toEqual(fast);
    expect(wild.scaleX).toBeCloseTo(1.18, 5);
    expect(wild.scaleY).toBeCloseTo(0.91, 5);
    expect(dropletDeform(Number.NaN)).toEqual({ scaleX: 1, scaleY: 1 });
  });

  it("clamps a deform back into the droplet range", () => {
    expect(clampDropletDeform(1.4, 0.5)).toEqual({ scaleX: 1.18, scaleY: 0.91 });
    expect(clampDropletDeform(0.8, 1.2)).toEqual({ scaleX: 1, scaleY: 1 });
    expect(clampDropletDeform(Number.NaN, Number.NaN)).toEqual({ scaleX: 1, scaleY: 1 });
  });
});
