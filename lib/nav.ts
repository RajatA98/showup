export type TabKey = "workouts" | "friends" | "wall" | "settings" | "checkin";

const SECTIONS: Record<string, TabKey> = {
  workouts: "workouts",
  friends: "friends",
  join: "friends",
  wall: "wall",
  settings: "settings",
  checkin: "checkin",
};

/** Which navigation item a path belongs to. Null means the page has no navigation bar. */
export function activeTab(pathname: string): TabKey | null {
  const section = pathname.split("/")[1] ?? "";
  return Object.hasOwn(SECTIONS, section) ? SECTIONS[section] : null;
}

/** Five scrub destinations from left to right, including the check-in plus. */
export const NAV_DEST_SLOTS = [0, 1, 2, 3, 4] as const;
export type NavDestSlot = (typeof NAV_DEST_SLOTS)[number];

export const NAV_DEST_HREFS = ["/workouts", "/friends", "/checkin", "/wall", "/settings"] as const;
export const NAV_DEST_KEYS = ["workouts", "friends", "checkin", "wall", "settings"] as const;

export const CHECKIN_DEST = 2 as const;

export type NavStripRect = {
  left: number;
  width: number;
};

export type NavStripMetrics = {
  paddingX: number;
  tabWidth: number;
  plusColumn: number;
  plusWidth: number;
  pillHeight: number;
};

export type NavStripHit = {
  index: NavDestSlot;
  /** Pill translateX in px from the first tab. Continuous while the thumb moves. */
  offset: number;
};

export type DropletDeform = {
  scaleX: number;
  scaleY: number;
};

const RUBBER = 0.55;
const STRETCH_MAX = 0.18;
const SQUASH_MAX = 0.09;
const VELOCITY_CAP = 2000;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (min > max) return min;
  return Math.min(max, Math.max(min, value));
}

export function navDestSlot(index: number): NavDestSlot {
  if (!Number.isFinite(index)) return 0;
  return clamp(Math.round(index), 0, 4) as NavDestSlot;
}

export function navStripReady(rect: NavStripRect, metrics: NavStripMetrics): boolean {
  return rect.width > 0 && metrics.tabWidth > 0;
}

function plusWidthOf(metrics: NavStripMetrics): number {
  if (metrics.plusWidth > 0) return metrics.plusWidth;
  if (metrics.plusColumn > 0) return Math.min(metrics.plusColumn, metrics.tabWidth);
  return metrics.tabWidth;
}

function pillHeightOf(metrics: NavStripMetrics): number {
  return metrics.pillHeight > 0 ? metrics.pillHeight : plusWidthOf(metrics);
}

/** Resting pill offset for a destination, in px from the first tab. */
export function navPillOffsetForDest(index: number, metrics: NavStripMetrics): number {
  if (metrics.tabWidth <= 0) return 0;
  const slot = navDestSlot(index);
  if (slot <= 1) return slot * metrics.tabWidth;
  if (slot === CHECKIN_DEST) {
    return metrics.tabWidth * 2 + (metrics.plusColumn - metrics.tabWidth) / 2;
  }
  return (slot - 1) * metrics.tabWidth + metrics.plusColumn;
}

export function navPillTravel(metrics: NavStripMetrics): { min: number; max: number } {
  return { min: 0, max: navPillOffsetForDest(4, metrics) };
}

function rubberDistance(overflow: number, dimension: number): number {
  return (1 - 1 / ((overflow * RUBBER) / dimension + 1)) * dimension;
}

/** iOS-style rubber band. Overflow past an edge is compressed into a short give. */
export function rubberBand(value: number, min: number, max: number, dimension: number): number {
  if (!(dimension > 0) || !Number.isFinite(value)) return clamp(value || 0, min, max);
  if (value < min) return min - rubberDistance(min - value, dimension);
  if (value > max) return max + rubberDistance(value - max, dimension);
  return value;
}

/** Which of the five destinations the thumb is over, including the check-in plus. */
export function navDestIndexAt(
  pointerX: number,
  rect: NavStripRect,
  metrics: NavStripMetrics,
): NavDestSlot {
  if (!navStripReady(rect, metrics) || !Number.isFinite(pointerX)) return 0;
  const x = pointerX - rect.left - metrics.paddingX;
  const tab = metrics.tabWidth;
  const plus = metrics.plusColumn;
  if (x < tab) return 0;
  if (x < tab * 2) return 1;
  if (x < tab * 2 + plus) return 2;
  if (x < tab * 3 + plus) return 3;
  return 4;
}

/**
 * Maps a pointer across the glass bar to a live destination and a continuous pill offset.
 * The pill stays centred under the thumb, then rubber-bands at the ends.
 */
export function hitTestNavStrip(
  pointerX: number,
  rect: NavStripRect,
  metrics: NavStripMetrics,
): NavStripHit {
  if (!navStripReady(rect, metrics) || !Number.isFinite(pointerX)) {
    return { index: 0, offset: 0 };
  }
  const { min, max } = navPillTravel(metrics);
  const raw = pointerX - rect.left - metrics.paddingX - metrics.tabWidth / 2;
  return {
    index: navDestIndexAt(pointerX, rect, metrics),
    offset: rubberBand(raw, min, max, metrics.tabWidth),
  };
}

/** 0 on a side tab, 1 when the droplet is parked on the plus. */
export function navPlusMorph(offset: number, metrics: NavStripMetrics): number {
  if (metrics.tabWidth <= 0 || !Number.isFinite(offset)) return 0;
  const plus = navPillOffsetForDest(CHECKIN_DEST, metrics);
  const left = navPillOffsetForDest(1, metrics);
  const right = navPillOffsetForDest(3, metrics);
  if (offset <= left || offset >= right) return 0;
  if (plus === left || plus === right) return offset === plus ? 1 : 0;
  if (offset <= plus) return (offset - left) / (plus - left);
  return (right - offset) / (right - plus);
}

/** Resting droplet scale for a destination. The plus morphs the pill into a circle. */
export function navDropletRestScale(index: number, metrics: NavStripMetrics): DropletDeform {
  return navDropletScaleAt(navPillOffsetForDest(index, metrics), metrics);
}

/** Continuous droplet scale as the pill travels, shrinking onto the plus. */
export function navDropletScaleAt(offset: number, metrics: NavStripMetrics): DropletDeform {
  if (metrics.tabWidth <= 0) return { scaleX: 1, scaleY: 1 };
  const t = navPlusMorph(offset, metrics);
  const plus = plusWidthOf(metrics);
  const height = pillHeightOf(metrics);
  return {
    scaleX: 1 + t * (plus / metrics.tabWidth - 1),
    scaleY: 1 + t * (plus / height - 1),
  };
}

/** Stretch with speed, squash a little on the other axis. Slow motion stays round. */
export function dropletDeform(velocityX: number): DropletDeform {
  const speed = Number.isFinite(velocityX) ? Math.min(Math.abs(velocityX), VELOCITY_CAP) : 0;
  const t = speed / VELOCITY_CAP;
  const amount = t * t;
  return {
    scaleX: 1 + amount * STRETCH_MAX,
    scaleY: 1 - amount * SQUASH_MAX,
  };
}

export function clampDropletDeform(scaleX: number, scaleY: number): DropletDeform {
  return {
    scaleX: Number.isFinite(scaleX) ? clamp(scaleX, 1, 1 + STRETCH_MAX) : 1,
    scaleY: Number.isFinite(scaleY) ? clamp(scaleY, 1 - SQUASH_MAX, 1) : 1,
  };
}

export function navHrefForSlot(index: number): (typeof NAV_DEST_HREFS)[number] {
  return NAV_DEST_HREFS[navDestSlot(index)];
}

export function navKeyForSlot(index: number): (typeof NAV_DEST_KEYS)[number] {
  return NAV_DEST_KEYS[navDestSlot(index)];
}
