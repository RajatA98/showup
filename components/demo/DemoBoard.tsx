"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react";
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
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[30rem] flex-col">
      <header className="on-dark sticky top-0 z-20 flex h-14 items-center justify-between bg-bg px-2">
        <Link href="/" aria-label="Back" className="btn btn-ghost">
          <ArrowLeftIcon size={20} aria-hidden="true" />
        </Link>
        <span className="chip mr-2">Demo. Nothing is saved.</span>
      </header>

      <main className="flex-1 px-4 pb-16 pt-5">
        <h1 className="text-2xl font-semibold tracking-tight">{DEMO_GROUP_NAME}</h1>
        <p className="text-[0.9375rem] text-mute">Today&apos;s board.</p>

        <div
          role="group"
          aria-label="Scenario"
          className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1"
        >
          {SCENARIOS.map((s) => {
            const on = scenario === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => reset(s.id)}
                className={`btn btn-sm shrink-0 ${on ? "bg-fg text-bg" : "btn-secondary"}`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <ul className="card mt-4 divide-y divide-line overflow-hidden">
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
                    <p className="mb-2 text-[0.9375rem] font-semibold">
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
                  <div className="flex items-center justify-between gap-3 rounded-[12px] bg-raised p-3">
                    <p className="text-[0.9375rem]">Excuse accepted. Marcus keeps his streak.</p>
                    <button type="button" onClick={judgeAgain} className="btn btn-secondary btn-sm shrink-0">
                      Judge again
                    </button>
                  </div>
                );
              }
            } else if (row.id === "dre" && scenario === "no_show" && !row.member.onWall) {
              children = (
                <div className="rounded-[12px] bg-raised p-3">
                  <p className="text-[0.9375rem]">Dre has not checked in. The day is almost over.</p>
                  <button type="button" onClick={endDay} className="btn btn-primary btn-block mt-3">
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
          <button type="button" onClick={() => setOverlayOpen(true)} className="btn btn-secondary btn-block mt-4">
            View {card.name}&apos;s card
          </button>
        ) : null}

        {done ? (
          <section className="card mt-6 p-5">
            <p className="text-lg font-semibold">Now it is your turn.</p>
            <Link href="/signup" className="btn btn-primary btn-block mt-4">
              Sign up
            </Link>
          </section>
        ) : null}

        <div className="mt-6 flex justify-center">
          <button type="button" onClick={() => reset()} className="btn btn-ghost btn-sm">
            Reset demo
          </button>
        </div>
      </main>

      {overlayOpen && card ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Wall of Shame card for ${card.name}`}
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur"
        >
          <div className="mx-auto flex min-h-full w-full max-w-[30rem] flex-col justify-center px-4 py-8">
            <WallCard card={card} revealed={revealed} />
            <div aria-live="polite" className="sr-only">
              {revealed >= ITEMS ? card.report : ""}
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOverlayOpen(false)}
              className="btn btn-secondary btn-block mt-4"
            >
              Close
            </button>
            {done ? (
              <section className="card mt-4 p-5">
                <p className="text-lg font-semibold">Now it is your turn.</p>
                <Link href="/signup" className="btn btn-primary btn-block mt-4">
                  Sign up
                </Link>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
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
      Rest days left: <span className="num">{restLeftCount}</span> of{" "}
      <span className="num">{REST_PER_WEEK}</span>
    </p>
  );

  if (scenario === "gym") {
    return (
      <div className="space-y-3">
        {restLine}
        {checkedIn ? (
          <p className="text-[0.9375rem]">Photo posted. Streak extended.</p>
        ) : (
          <button type="button" onClick={() => onCheckIn("gym")} className="btn btn-primary btn-block">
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
        {checkedIn ? <p className="text-[0.9375rem]">Rest day logged. Streak extended.</p> : null}
        <button
          type="button"
          onClick={() => onCheckIn("rest")}
          disabled={none || checkedIn}
          className={`btn btn-block ${none || checkedIn ? "btn-secondary" : "btn-primary"}`}
        >
          {none ? "No rest days left this week." : "Take a rest day"}
        </button>
      </div>
    );
  }

  return restLine;
}
