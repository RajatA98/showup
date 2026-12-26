import Link from "next/link";
import type { TabKey } from "@/lib/nav";

/**
 * The app frame: a phone-width column with a top bar. The floating tab bar is in the root layout.
 * Used by every feed, the check-in screen, and Settings.
 */
export default function AppShell({
  signedIn,
  title,
  action,
  children,
}: {
  /** Names the section. The navigation bar reads the address instead, so this draws nothing. */
  active: TabKey | null;
  signedIn: boolean;
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[30rem] flex-col">
      <header
        className="on-dark sticky top-0 z-20 bg-bg"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center px-4">
          <span />
          <Link href={signedIn ? "/friends" : "/login"} className="text-[1.0625rem] font-semibold tracking-tight text-fg">
            Showup
          </Link>
          <div className="flex items-center justify-end gap-2">{action}</div>
        </div>
      </header>
      <main className="nav-clear flex-1 px-4 pt-5">
        {title && <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>}
        {children}
      </main>
    </div>
  );
}
