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
