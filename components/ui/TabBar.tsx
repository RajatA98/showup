"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarbellIcon, GearIcon, PlusIcon, UsersThreeIcon, WarningOctagonIcon } from "@phosphor-icons/react";
import { activeTab, type TabKey } from "@/lib/nav";

/** `slot` is the tab's place from the left, not counting the check-in button. */
const LEFT = [
  { key: "workouts", href: "/workouts", label: "Workouts", Icon: BarbellIcon, slot: 0 },
  { key: "friends", href: "/friends", label: "Friends", Icon: UsersThreeIcon, slot: 1 },
] as const;

const RIGHT = [
  { key: "wall", href: "/wall", label: "Wall", Icon: WarningOctagonIcon, slot: 2 },
  { key: "settings", href: "/settings", label: "Settings", Icon: GearIcon, slot: 3 },
] as const;

type Tab = (typeof LEFT)[number] | (typeof RIGHT)[number];

/**
 * A glass bar that floats over the page: two tabs, the check-in button in the middle, two tabs.
 * It lives in the root layout so it stays mounted between pages, which lets the pill slide.
 */
export default function TabBar() {
  const pathname = usePathname();
  const current = activeTab(pathname);

  // The tapped item lights up at once. The page itself may still be loading.
  const [tapped, setTapped] = useState<TabKey | null>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setTapped(null);
  }

  if (!current) return null;
  const lit = tapped ?? current;

  const renderTab = ({ key, href, label, Icon, slot }: Tab) => (
    <Link
      key={key}
      href={href}
      onNavigate={() => setTapped(key)}
      aria-current={current === key ? "page" : undefined}
      data-lit={lit === key}
      data-slot={slot}
      className="nav-tab"
    >
      <span className="nav-icon" aria-hidden="true">
        <Icon size={23} weight="regular" />
        <Icon size={23} weight="fill" />
      </span>
      {label}
    </Link>
  );

  return (
    <nav aria-label="Main" className="nav-dock">
      <div className="nav-glass">
        {LEFT.map(renderTab)}
        <Link
          href="/checkin"
          onNavigate={() => setTapped("checkin")}
          aria-label="Check in"
          aria-current={current === "checkin" ? "page" : undefined}
          data-lit={lit === "checkin"}
          className="nav-plus"
        >
          <PlusIcon size={26} weight="bold" aria-hidden="true" />
        </Link>
        {RIGHT.map(renderTab)}
        <span className="nav-pill" aria-hidden="true" />
      </div>
    </nav>
  );
}
