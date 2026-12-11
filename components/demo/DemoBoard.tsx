"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BoardRow from "@/components/BoardRow";
import ExcusePanel from "@/components/ExcusePanel";
import WallCard from "@/components/WallCard";
import {
  REST_PER_WEEK,
  applyCheckin,
  applyMiss,
  applyRuling,
  buildCard,
  restLeft,
  type WallCardData,
} from "@/lib/rules";
import {
  DEMO_BOARD,
  DEMO_GROUP_NAME,
  DEMO_TODAY,
  MARCUS_REPORT,
  type BoardStatus,
  type DemoMember,
} from "@/lib/seed";

type Scenario = "excuse" | "no_show" | "gym" | "rest";

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: "excuse", label: "Excuse" },
  { id: "no_show", label: "No-show" },
  { id: "gym", label: "Gym check-in" },
  { id: "rest", label: "Rest day" },
];

const STEP_MS = 450;
const ITEMS = 5;

interface Row extends DemoMember {
  excused?: boolean;
}

function seedBoard(scenario: Scenario): Row[] {
  return DEMO_BOARD.map((m) => {
    const row: Row = { ...m, member: { ...m.member } };
    if (scenario === "no_show" && m.id === "dre") row.status = "none";
    if ((scenario === "gym" || scenario === "rest") && m.id === "you") row.status = "none";
    return row;
  });
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const primaryBtn =
  "font-display inline-flex min-h-[52px] w-full items-center justify-center bg-gold px-6 text-xl font-black text-ink disabled:bg-line disabled:text-mute sm:w-auto";
const secondaryBtn =
  "font-display inline-flex min-h-[52px] w-full items-center justify-center border-2 border-paper px-6 text-xl font-black text-paper sm:w-auto";

export default function DemoBoard() {
  const [scenario, setScenario] = useState<Scenario>("excuse");
  const [board, setBoard] = useState<Row[]>(() => seedBoard("excuse"));
  const [card, setCard] = useState<WallCardData | null>(null);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlayOpen(false);
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [overlayOpen]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const update = (id: Row["id"], fn: (r: Row) => Row) =>
    setBoard((b) => b.map((r) => (r.id === id ? fn(r) : r)));

  /** Shows a card full screen, stat lines one at a time, report last. */
  const reveal = (next: WallCardData) => {
    setCard(next);
    setBusy(true);
    if (prefersReducedMotion()) {
      setRevealed(ITEMS);
      setOverlayOpen(true);
      setBusy(false);
      setDone(true);
      return;
    }
    setRevealed(0);
    later(() => setOverlayOpen(true), 700);
    for (let i = 1; i <= ITEMS; i++) {
      later(() => setRevealed(i), 700 + STEP_MS * i);
    }
    later(() => {
      setBusy(false);
      setDone(true);
    }, 700 + STEP_MS * ITEMS);
  };

  const reset = (next: Scenario = scenario) => {
    clearTimers();
    setScenario(next);
    setBoard(seedBoard(next));
    setCard(null);
    setOverlayOpen(false);
    setRevealed(0);
    setDone(false);
    setBusy(false);
  };

  const marcus = board.find((r) => r.id === "marcus")!;
  const you = board.find((r) => r.id === "you")!;
  const dre = board.find((r) => r.id === "dre")!;

  const callBs = () => {
    const r = applyRuling(marcus.member, "reject");
    update("marcus", (row) => ({ ...row, member: r.member, status: "none" }));
    reveal(
      buildCard({
        name: marcus.name,
        streakLost: r.streakLost,
        kind: "rejected",
        reason: marcus.excuse?.reason,
        note: marcus.excuse?.note,
        report: MARCUS_REPORT,
      }),
    );
  };

  const approve = () => {
    const r = applyRuling(marcus.member, "approve");
    update("marcus", (row) => ({ ...row, member: r.member, excused: true }));
    setDone(true);
  };

  const judgeAgain = () => {
    update("marcus", (row) => ({ ...row, excused: false, status: "pending" }));
    setDone(false);
  };

  const endDay = () => {
    const r = applyMiss(dre.member);
    update("dre", (row) => ({ ...row, member: r.member }));
    reveal(buildCard({ name: dre.name, streakLost: r.streakLost, kind: "no_show" }));
  };

  const checkIn = (type: "gym" | "rest") => {
    const r = applyCheckin(you.member, type, DEMO_TODAY);
    if (!r.ok) return;
    const status: BoardStatus = type === "gym" ? "checked_in" : "resting";
    update("you", (row) => ({ ...row, member: r.member, status }));
    setDone(true);
  };

  const youRestLeft = restLeft(you.member, DEMO_TODAY);
  const marcusPending = marcus.status === "pending" && !marcus.excused && !marcus.member.onWall;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-16 pt-4">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/" className="underline underline-offset-4">
          Back
        </Link>
        <span className="text-mute">Demo. Nothing is saved.</span>
      </nav>

      <h1 className="font-display mt-6 text-5xl font-black leading-none">{DEMO_GROUP_NAME}</h1>
      <p className="mt-1 text-mute">Today&apos;s board.</p>

      <div className="mt-5" role="group" aria-label="Scenario">
        <p className="font-display text-sm font-black uppercase tracking-wider text-mute">
          Scenario
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={scenario === s.id}
              onClick={() => reset(s.id)}
              className={`font-display min-h-[44px] border-2 px-3 text-lg font-black ${
                scenario === s.id ? "border-gold bg-gold text-ink" : "border-line text-paper"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-6 border-t-2 border-line">
        {board.map((row) => {
          const isMarcus = row.id === "marcus";
          const isYou = row.id === "you";
          let children: React.ReactNode = null;

          if (isYou) {
            children = (
              <YouPanel
                scenario={scenario}
                restLeftCount={youRestLeft}
                checkedIn={row.status !== "none"}
                onCheckIn={checkIn}
              />
            );
          } else if (isMarcus && scenario === "excuse" && row.excuse) {
            if (marcusPending) {
              children = (
                <div>
                  <p className="font-display mb-2 text-xl font-black">
                    Marcus says he is sick. You decide.
                  </p>
                  <ExcusePanel
                    name={row.name}
                    reason={row.excuse.reason}
                    note={row.excuse.note}
                    photoUrl={row.excuse.photoUrl}
                    canRule
                    busy={busy}
                    onApprove={approve}
                    onCallBs={callBs}
                  />
                </div>
              );
            } else if (row.excused) {
              children = (
                <div className="border-2 border-line p-4">
                  <p>Excuse accepted. Marcus keeps his streak.</p>
                  <button type="button" onClick={judgeAgain} className={`${secondaryBtn} mt-3`}>
                    Judge again
                  </button>
                </div>
              );
            }
          } else if (row.id === "dre" && scenario === "no_show" && !row.member.onWall) {
            children = (
              <div className="border-2 border-line p-4">
                <p>Dre has not checked in. The day is almost over.</p>
                <button type="button" onClick={endDay} className={`${primaryBtn} mt-3`}>
                  End the day
                </button>
              </div>
            );
          }

          return (
            <BoardRow
              key={row.id}
              name={row.name}
              streak={row.member.streak}
              status={row.status}
              onWall={row.member.onWall}
              isYou={row.isYou}
              statusLabel={row.excused ? "Excused" : undefined}
            >
              {children}
            </BoardRow>
          );
        })}
      </ul>

      {card && !overlayOpen && done ? (
        <button
          type="button"
          onClick={() => setOverlayOpen(true)}
          className="mt-4 underline underline-offset-4"
        >
          View {card.name}&apos;s card
        </button>
      ) : null}

      {done ? (
        <section className="mt-10 border-t-2 border-line pt-6">
          <p className="font-display text-4xl font-black leading-none">Now it is your turn.</p>
          <Link href="/signup" className={`${primaryBtn} mt-5`}>
            Sign up
          </Link>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap items-center gap-5 text-sm">
        <button type="button" onClick={() => reset()} className="underline underline-offset-4">
          Reset demo
        </button>
      </div>

      {overlayOpen && card ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Wall of Shame card for ${card.name}`}
          className="fixed inset-0 z-50 overflow-y-auto bg-ink"
        >
          <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center px-5 py-8">
            <WallCard card={card} revealed={revealed} />
            <div aria-live="polite" className="sr-only">
              {revealed >= ITEMS ? card.report : ""}
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOverlayOpen(false)}
              className={`${secondaryBtn} mt-6`}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function YouPanel({
  scenario,
  restLeftCount,
  checkedIn,
  onCheckIn,
}: {
  scenario: Scenario;
  restLeftCount: number;
  checkedIn: boolean;
  onCheckIn: (type: "gym" | "rest") => void;
}) {
  const restLine = (
    <p className="text-sm text-mute">
      Rest days left: {restLeftCount} of {REST_PER_WEEK}
    </p>
  );

  if (scenario === "gym") {
    return (
      <div className="space-y-3">
        {restLine}
        {checkedIn ? (
          <p>Photo posted. Streak extended.</p>
        ) : (
          <button type="button" onClick={() => onCheckIn("gym")} className={primaryBtn}>
            Post gym photo
          </button>
        )}
      </div>
    );
  }

  if (scenario === "rest") {
    const none = restLeftCount === 0;
    return (
      <div className="space-y-3">
        {restLine}
        {checkedIn ? <p>Rest day logged. Streak extended.</p> : null}
        <button
          type="button"
          onClick={() => onCheckIn("rest")}
          disabled={none || checkedIn}
          className={primaryBtn}
        >
          {none ? "No rest days left this week." : "Take a rest day"}
        </button>
      </div>
    );
  }

  return restLine;
}
