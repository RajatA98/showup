"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string }[] = [
  { href: "/checkin", label: "Check in" },
  { href: "/board", label: "Friends" },
  { href: "/wall", label: "Wall of Shame" },
];

const tabBase =
  "font-display flex min-h-[60px] flex-1 items-center justify-center px-2 text-center text-lg font-black leading-tight sm:text-xl";

/**
 * Fixed bottom bar. Pages that use it need bottom padding (pb-28) so content is not covered.
 * Pass signedIn={false} to show "Sign up" and "Try the demo" instead of the member tabs.
 */
export default function Nav({ signedIn = true }: { signedIn?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-paper bg-ink pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex w-full max-w-[64rem] divide-x-2 divide-line">
        {signedIn ? (
          TABS.map((tab) => {
            const current = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={`${tabBase} ${current ? "text-gold" : "text-paper"}`}
              >
                {tab.label}
              </Link>
            );
          })
        ) : (
          <>
            <Link href="/signup" className={`${tabBase} bg-gold text-ink`}>
              Sign up
            </Link>
            <Link href="/demo" className={`${tabBase} text-paper`}>
              Try the demo
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
