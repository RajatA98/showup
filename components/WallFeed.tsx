"use client";

import { useEffect, useState, useTransition } from "react";
import { WarningOctagonIcon } from "@phosphor-icons/react";
import { hideCard } from "@/app/board/actions";
import WallCard from "@/components/WallCard";
import { createClient } from "@/lib/supabase/client";
import { isVisibleMemberCard } from "@/lib/wall";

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
    <div className="mt-1">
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
        className="btn btn-ghost btn-sm"
      >
        Hide
      </button>
      {message ? <p className="mt-1 text-sm text-shame" role="alert">{message}</p> : null}
    </div>
  );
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
            const row = payload.new as WallRow & { user_id?: string | null };
            if (!isVisibleMemberCard(row)) return;
            setRows((prev) =>
              [row, ...prev.filter((r) => r.id !== row.id)].slice(0, LIMIT),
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

  if (rows.length === 0) {
    return (
      <section className="card mt-5 flex flex-col items-center px-5 py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised text-mute">
          <WarningOctagonIcon size={22} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-semibold">No one is on the wall.</h2>
        <p className="mt-1 max-w-[20rem] text-[0.9375rem] text-mute">
          Miss a day without a ruling and your name goes up here.
        </p>
      </section>
    );
  }

  return (
    <ol className="mt-5 space-y-4">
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
          {isAdmin ? (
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
