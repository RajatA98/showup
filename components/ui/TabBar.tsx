import Link from "next/link";
import { BarbellIcon, PlusIcon, UsersThreeIcon, WarningOctagonIcon } from "@phosphor-icons/react/dist/ssr";

export type TabKey = "workouts" | "friends" | "wall" | "checkin";

const TABS = [
  { key: "workouts", href: "/workouts", label: "Workouts", Icon: BarbellIcon },
  { key: "friends", href: "/friends", label: "Friends", Icon: UsersThreeIcon },
  { key: "wall", href: "/wall", label: "Wall of Shame", Icon: WarningOctagonIcon },
] as const;

/** Bottom navigation: the three feeds, plus the check-in button for signed-in members. */
export default function TabBar({ active, signedIn }: { active: TabKey | null; signedIn: boolean }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-16 w-full max-w-[30rem] items-center px-2">
        {TABS.map(({ key, href, label, Icon }) => {
          const on = active === key;
          return (
            <Link
              key={key}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex h-full flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${
                on ? "text-fg" : "text-dim"
              }`}
            >
              <Icon size={22} weight={on ? "fill" : "regular"} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
        <Link
          href={signedIn ? "/checkin" : "/signup"}
          aria-label={signedIn ? "Check in" : "Sign up"}
          aria-current={active === "checkin" ? "page" : undefined}
          className="ml-1 mr-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-fg text-bg transition-transform active:scale-95"
        >
          <PlusIcon size={22} weight="bold" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
