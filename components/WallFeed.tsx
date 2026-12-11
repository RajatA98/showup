"use client";

import { useEffect, useState, useTransition } from "react";
import { hideCard } from "@/app/board/actions";
import WallCard from "@/components/WallCard";
import { createClient } from "@/lib/supabase/client";

export interface WallRow {
  id: string;
  display_name: string;
  streak_lost: number;
  excuse: string;
  evidence: string;
  ruling: string;
  report_text: string;
  hidden?: boolean;
  created_at?: string;
}

const LIMIT = 50;

function HideButton({ id, onHidden }: { id: string; onHidden: () => void }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await hideCard(id);
            if (res.ok) onHidden();
            else setMessage(res.message);
          })
        }
        className="font-display min-h-[44px] border-2 border-line px-4 text-lg font-black text-mute disabled:opacity-50"
      >
        Hide
      </button>
      {message ? <p className="mt-1 text-sm text-shame">{message}</p> : null}
    </div>
  );
}

/** Fallback seed rows have ids starting with "seed-". */
export function isSeed(row: WallRow): boolean {
  return row.id.startsWith("seed-");
}

export default function WallFeed({
  initial,
  isAdmin = false,
}: {
  initial: WallRow[];
  isAdmin?: boolean;
}) {
  const [rows, setRows] = useState<WallRow[]>(initial);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("wall-cards")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wall_cards" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as WallRow;
            if (row.hidden) return;
            // The first live card replaces the fallback seed.
            setRows((prev) =>
              [row, ...prev.filter((r) => r.id !== row.id && !isSeed(r))].slice(0, LIMIT),
            );
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as WallRow;
            setRows((prev) =>
              row.hidden
                ? prev.filter((r) => r.id !== row.id)
                : prev.map((r) => (r.id === row.id ? row : r)),
            );
          } else if (payload.eventType === "DELETE") {
            const old = payload.old as Partial<WallRow>;
            if (old.id) setRows((prev) => prev.filter((r) => r.id !== old.id));
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <ol className="mt-8 grid gap-6 md:grid-cols-2">
      {rows.map((row) => (
        <li key={row.id}>
          <WallCard
            card={{
              name: row.display_name,
              streakLost: row.streak_lost,
              excuse: row.excuse,
              evidence: row.evidence,
              ruling: row.ruling,
              report: row.report_text,
            }}
          />
          {isAdmin && !isSeed(row) ? (
            <HideButton
              id={row.id}
              onHidden={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
