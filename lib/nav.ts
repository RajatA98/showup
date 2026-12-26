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

/** Main tabs from left to right. The check-in button sits between slots 1 and 2. */
export const NAV_TAB_SLOTS = [0, 1, 2, 3] as const;
export type NavTabSlot = (typeof NAV_TAB_SLOTS)[number];

export const NAV_TAB_HREFS = ["/workouts", "/friends", "/wall", "/settings"] as const;
export const NAV_TAB_KEYS = ["workouts", "friends", "wall", "settings"] as const;

export type NavStripRect = {
  left: number;
  width: number;
};

export type NavStripMetrics = {
  paddingX: number;
  tabWidth: number;
  plusColumn: number;
};

export type NavStripHit = {
  index: NavTabSlot;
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

export function navTabSlot(index: number): NavTabSlot {
  if (!Number.isFinite(index)) return 0;
  return clamp(Math.round(index), 0, 3) as NavTabSlot;
}

export function navStripReady(rect: NavStripRect, metrics: NavStripMetrics): boolean {
  return rect.width > 0 && metrics.tabWidth > 0;
}

/** Resting pill offset for a tab, in px from the first tab. */
export function navPillOffsetForTab(index: number, metrics: NavStripMetrics): number {
  if (metrics.tabWidth <= 0) return 0;
  const slot = navTabSlot(index);
  return slot <= 1 ? slot * metrics.tabWidth : slot * metrics.tabWidth + metrics.plusColumn;
}

export function navPillTravel(metrics: NavStripMetrics): { min: number; max: number } {
  return { min: 0, max: navPillOffsetForTab(3, metrics) };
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

/** Which tab the thumb is over. The check-in column splits to the nearer neighbour. */
export function navTabIndexAt(
  pointerX: number,
  rect: NavStripRect,
  metrics: NavStripMetrics,
): NavTabSlot {
  if (!navStripReady(rect, metrics) || !Number.isFinite(pointerX)) return 0;
  const x = pointerX - rect.left - metrics.paddingX;
  const tab = metrics.tabWidth;
  const plus = metrics.plusColumn;
  if (x < tab) return 0;
  if (x < tab * 2 + plus / 2) return 1;
  if (x < tab * 3 + plus) return 2;
  return 3;
}

/**
 * Maps a pointer across the glass bar to a live tab and a continuous pill offset.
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
    index: navTabIndexAt(pointerX, rect, metrics),
    offset: rubberBand(raw, min, max, metrics.tabWidth),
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

export function navHrefForSlot(index: number): (typeof NAV_TAB_HREFS)[number] {
  return NAV_TAB_HREFS[navTabSlot(index)];
}

export function navKeyForSlot(index: number): (typeof NAV_TAB_KEYS)[number] {
  return NAV_TAB_KEYS[navTabSlot(index)];
}
