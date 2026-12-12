import Link from "next/link";
import TabBar, { type TabKey } from "./TabBar";

/**
 * The app frame: a phone-width column with a top bar and the bottom tab bar.
 * Used by every feed and by the check-in screen.
 */
export default function AppShell({
  active,
  signedIn,
  title,
  action,
  children,
}: {
  active: TabKey | null;
  signedIn: boolean;
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[30rem] flex-col">
      <header className="on-dark sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center bg-bg px-4">
        <span />
        <Link href={signedIn ? "/friends" : "/login"} className="text-[1.0625rem] font-semibold tracking-tight text-fg">
          Showup
        </Link>
        <div className="flex items-center justify-end gap-2">{action}</div>
      </header>
      <main className="flex-1 px-4 pb-28 pt-5">
        {title && <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>}
        {children}
      </main>
      <TabBar active={active} signedIn={signedIn} />
    </div>
  );
}
