import { describe, expect, it } from "vitest";
import {
  activeTab,
  clamp,
  clampDropletDeform,
  dropletDeform,
  hitTestNavStrip,
  navDestIndexAt,
  navDropletRestScale,
  navDropletScaleAt,
  navHrefForSlot,
  navKeyForSlot,
  navPillOffsetForDest,
  navPillTravel,
  navPlusMorph,
  rubberBand,
  type NavStripMetrics,
  type NavStripRect,
} from "./nav";

const RECT: NavStripRect = { left: 20, width: 360 };
const METRICS: NavStripMetrics = {
  paddingX: 6,
  tabWidth: 70,
  plusColumn: 68,
  plusWidth: 56,
  pillHeight: 56,
};

/** Viewport X at the centre of a laid-out tab. Wall and Settings sit after the plus column. */
function tabCentre(slot: 0 | 1 | 2 | 3): number {
  const left =
    RECT.left +
    METRICS.paddingX +
    slot * METRICS.tabWidth +
    (slot >= 2 ? METRICS.plusColumn : 0);
  return left + METRICS.tabWidth / 2;
}

function plusCentre(): number {
  return RECT.left + METRICS.paddingX + METRICS.tabWidth * 2 + METRICS.plusColumn / 2;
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

  it("matches check-in on nested check-in paths", () => {
    expect(activeTab("/checkin")).toBe("checkin");
    expect(activeTab("/checkin/today")).toBe("checkin");
  });

  it("hides the bar on sign-in, sign-up and unknown pages", () => {
    expect(activeTab("/login")).toBeNull();
    expect(activeTab("/signup")).toBeNull();
    expect(activeTab("/")).toBeNull();
    expect(activeTab("/wallpaper")).toBeNull();
  });
});

describe("nav pill rest positions", () => {
  it("parks the pill on each tab and on the check-in plus", () => {
    expect(navPillOffsetForDest(0, METRICS)).toBe(0);
    expect(navPillOffsetForDest(1, METRICS)).toBe(70);
    expect(navPillOffsetForDest(2, METRICS)).toBe(139);
    expect(navPillOffsetForDest(3, METRICS)).toBe(208);
    expect(navPillOffsetForDest(4, METRICS)).toBe(278);
  });

  it("clamps a wild index onto the first or last destination", () => {
    expect(navPillOffsetForDest(-4, METRICS)).toBe(0);
    expect(navPillOffsetForDest(9, METRICS)).toBe(278);
    expect(navHrefForSlot(-1)).toBe("/workouts");
    expect(navHrefForSlot(2)).toBe("/checkin");
    expect(navHrefForSlot(8)).toBe("/settings");
    expect(navKeyForSlot(2)).toBe("checkin");
    expect(navKeyForSlot(9)).toBe("settings");
  });

  it("returns a zero offset when the tab has no width", () => {
    expect(navPillOffsetForDest(2, { ...METRICS, tabWidth: 0 })).toBe(0);
    expect(navPillTravel({ ...METRICS, tabWidth: 0 })).toEqual({ min: 0, max: 0 });
  });
});

describe("navDestIndexAt", () => {
  it("maps each of the five destinations, including the edges of the strip", () => {
    expect(navDestIndexAt(RECT.left, RECT, METRICS)).toBe(0);
    expect(navDestIndexAt(tabCentre(0), RECT, METRICS)).toBe(0);
    expect(navDestIndexAt(tabCentre(1), RECT, METRICS)).toBe(1);
    expect(navDestIndexAt(plusCentre(), RECT, METRICS)).toBe(2);
    expect(navDestIndexAt(tabCentre(2), RECT, METRICS)).toBe(3);
    expect(navDestIndexAt(tabCentre(3), RECT, METRICS)).toBe(4);
    expect(navDestIndexAt(RECT.left + RECT.width, RECT, METRICS)).toBe(4);
  });

  it("lands on check-in across the whole plus column", () => {
    const plusLeft = RECT.left + METRICS.paddingX + METRICS.tabWidth * 2;
    expect(navDestIndexAt(plusLeft + 1, RECT, METRICS)).toBe(2);
    expect(navDestIndexAt(plusLeft + METRICS.plusColumn / 2, RECT, METRICS)).toBe(2);
    expect(navDestIndexAt(plusLeft + METRICS.plusColumn - 1, RECT, METRICS)).toBe(2);
    expect(navDestIndexAt(plusLeft - 1, RECT, METRICS)).toBe(1);
    expect(navDestIndexAt(plusLeft + METRICS.plusColumn + 1, RECT, METRICS)).toBe(3);
  });

  it("clamps pointers past either end of the bar", () => {
    expect(navDestIndexAt(RECT.left - 80, RECT, METRICS)).toBe(0);
    expect(navDestIndexAt(RECT.left + RECT.width + 80, RECT, METRICS)).toBe(4);
  });

  it("guards a zero-width strip", () => {
    expect(navDestIndexAt(40, { left: 0, width: 0 }, METRICS)).toBe(0);
    expect(navDestIndexAt(40, RECT, { ...METRICS, tabWidth: 0 })).toBe(0);
  });
});

describe("hitTestNavStrip", () => {
  it("centres the pill under the thumb on each tab and on plus", () => {
    expect(hitTestNavStrip(tabCentre(0), RECT, METRICS)).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(tabCentre(1), RECT, METRICS)).toEqual({ index: 1, offset: 70 });
    expect(hitTestNavStrip(plusCentre(), RECT, METRICS)).toEqual({ index: 2, offset: 139 });
    expect(hitTestNavStrip(tabCentre(2), RECT, METRICS)).toEqual({ index: 3, offset: 208 });
    expect(hitTestNavStrip(tabCentre(3), RECT, METRICS)).toEqual({ index: 4, offset: 278 });
  });

  it("moves the pill continuously between tabs, including across check-in", () => {
    const midFriendsPlus = (tabCentre(1) + plusCentre()) / 2;
    const toPlus = hitTestNavStrip(midFriendsPlus, RECT, METRICS);
    expect(toPlus.offset).toBeGreaterThan(70);
    expect(toPlus.offset).toBeLessThan(139);

    const midPlusWall = (plusCentre() + tabCentre(2)) / 2;
    const fromPlus = hitTestNavStrip(midPlusWall, RECT, METRICS);
    expect(fromPlus.offset).toBeGreaterThan(139);
    expect(fromPlus.offset).toBeLessThan(208);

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
    expect(right.index).toBe(4);
    expect(right.offset).toBeGreaterThan(max);
    expect(right.offset).toBeLessThan(max + METRICS.tabWidth);
  });

  it("guards a zero-width strip and a missing pointer", () => {
    expect(hitTestNavStrip(40, { left: 0, width: 0 }, METRICS)).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(40, RECT, { ...METRICS, tabWidth: 0 })).toEqual({ index: 0, offset: 0 });
    expect(hitTestNavStrip(Number.NaN, RECT, METRICS)).toEqual({ index: 0, offset: 0 });
  });
});

describe("plus droplet morph", () => {
  it("stays tab-sized on the side tabs and shrinks onto the plus", () => {
    expect(navPlusMorph(0, METRICS)).toBe(0);
    expect(navPlusMorph(70, METRICS)).toBe(0);
    expect(navPlusMorph(139, METRICS)).toBe(1);
    expect(navPlusMorph(208, METRICS)).toBe(0);
    expect(navPlusMorph(278, METRICS)).toBe(0);
    expect(navDropletRestScale(0, METRICS)).toEqual({ scaleX: 1, scaleY: 1 });
    expect(navDropletRestScale(2, METRICS).scaleX).toBeCloseTo(56 / 70, 5);
    expect(navDropletRestScale(2, METRICS).scaleY).toBeCloseTo(1, 5);
    expect(navDropletRestScale(4, METRICS)).toEqual({ scaleX: 1, scaleY: 1 });
  });

  it("morphs continuously while the thumb glides onto plus", () => {
    const mid = navDropletScaleAt((70 + 139) / 2, METRICS);
    expect(mid.scaleX).toBeGreaterThan(56 / 70);
    expect(mid.scaleX).toBeLessThan(1);
    expect(navPlusMorph((70 + 139) / 2, METRICS)).toBeCloseTo(0.5, 5);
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
