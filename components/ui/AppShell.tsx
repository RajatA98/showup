import Link from "next/link";
import { GearIcon } from "@phosphor-icons/react/dist/ssr";
import TabBar, { type TabKey } from "./TabBar";

/**
 * The app frame: a phone-width column with a top bar and the bottom tab bar.
 * Used by every feed, the check-in screen, and Settings.
 */
export default function AppShell({
  active,
  signedIn,
  title,
  action,
  children,
}: {
  active: TabKey | "settings" | null;
  signedIn: boolean;
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const onSettings = active === "settings";
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[30rem] flex-col">
      <header
        className="on-dark sticky top-0 z-20 bg-bg"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center px-4">
          {signedIn ? (
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={onSettings ? "page" : undefined}
              className={`-ml-2 flex h-11 w-11 items-center justify-center rounded-full ${
                onSettings ? "text-fg" : "text-mute"
              }`}
            >
              <GearIcon size={22} weight={onSettings ? "fill" : "regular"} aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
          <Link href={signedIn ? "/friends" : "/login"} className="text-[1.0625rem] font-semibold tracking-tight text-fg">
            Showup
          </Link>
          <div className="flex items-center justify-end gap-2">{action}</div>
        </div>
      </header>
      <main className="flex-1 px-4 pb-28 pt-5">
        {title && <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>}
        {children}
      </main>
      <TabBar active={active === "settings" ? null : active} signedIn={signedIn} />
    </div>
  );
}
