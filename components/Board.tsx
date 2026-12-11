"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { endDay, rule, signExcusePhotos } from "@/app/board/actions";
import BoardRow, { type BoardRowStatus } from "@/components/BoardRow";
import ExcusePanel from "@/components/ExcusePanel";
import { REST_PER_WEEK, restLeft } from "@/lib/rules";
import { createClient } from "@/lib/supabase/client";

export interface BoardProfile {
  id: string;
  display_name: string;
  streak: number;
  rest_used: number;
  week_start: string;
  on_wall: boolean;
  is_admin: boolean;
}

export interface BoardCheckin {
  id: string;
  user_id: string;
  type: "gym" | "rest" | "excuse";
  photo_path: string | null;
  excuse_reason: "sick" | "injured" | null;
  excuse_note: string | null;
  excuse_status: "pending" | "approved" | "rejected" | null;
}

// Kept in step with app/friends/[id]/page.tsx.
const PROFILE_COLUMNS = "id, display_name, streak, rest_used, week_start, on_wall, is_admin";
const CHECKIN_COLUMNS = "id, user_id, type, photo_path, excuse_reason, excuse_note, excuse_status";
const DEBOUNCE_MS = 150;

function statusOf(c: BoardCheckin | undefined): { status: BoardRowStatus; label?: string } {
  if (!c) return { status: "none" };
  if (c.type === "gym") return { status: "checked_in" };
  if (c.type === "rest") return { status: "resting" };
  if (c.excuse_status === "pending") return { status: "pending" };
  if (c.excuse_status === "approved") return { status: "none", label: "Excused" };
  return { status: "none", label: "Excuse rejected" };
}

function EndDayButton() {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);

  const onClick = () => {
    if (!armed) {
      setArmed(true);
      setMessage(null);
      return;
    }
    setArmed(false);
    start(async () => {
      const res = await endDay();
      if (!res.ok) setMessage(res.message);
      else setMessage(res.count === 1 ? "Day ended. 1 member processed." : `Day ended. ${res.count} members processed.`);
    });
  };

  return (
    <section className="mt-8 border-t border-line pt-5" aria-label="Admin">
      <p className="text-sm text-dim">Admin</p>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="btn btn-danger btn-sm mt-3"
      >
        {pending ? "Ending the day" : armed ? "Tap again to end the day" : "End day"}
      </button>
      {message ? (
        <p className="mt-2 text-sm text-mute" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}

export default function Board({
  groupId,
  userId,
  today,
  initialProfiles,
  initialCheckins,
  initialPhotoUrls = {},
}: {
  groupId: string;
  userId: string;
  today: string;
  /** Profiles of this group's members only. */
  initialProfiles: BoardProfile[];
  /** Today's check-ins of this group's members only. */
  initialCheckins: BoardCheckin[];
  /** Signed photo URLs for pending excuses, keyed by check-in id. */
  initialPhotoUrls?: Record<string, string>;
}) {
  const [profiles, setProfiles] = useState<BoardProfile[]>(initialProfiles);
  const [checkins, setCheckins] = useState<BoardCheckin[]>(initialCheckins);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>(initialPhotoUrls);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [, startTransition] = useTransition();
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  const getSupabase = useCallback(() => {
    if (!supabaseRef.current) supabaseRef.current = createClient();
    return supabaseRef.current;
  }, []);

  // Members first, then their profiles and today's check-ins.
  const refetch = useCallback(async () => {
    const supabase = getSupabase();
    const m = await supabase.from("memberships").select("user_id").eq("group_id", groupId);
    if (m.error || !m.data) return;
    const ids = m.data.map((r: { user_id: string }) => r.user_id);
    if (ids.length === 0) {
      setProfiles([]);
      setCheckins([]);
      return;
    }
    const [p, c] = await Promise.all([
      supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .in("id", ids)
        .order("streak", { ascending: false })
        .order("display_name", { ascending: true })
        .returns<BoardProfile[]>(),
      supabase
        .from("checkins")
        .select(CHECKIN_COLUMNS)
        .eq("day", today)
        .in("user_id", ids)
        .returns<BoardCheckin[]>(),
    ]);
    if (!p.error && p.data) setProfiles(p.data);
    if (!c.error && c.data) setCheckins(c.data);
  }, [getSupabase, groupId, today]);

  // Live: a change to this group's members, any profile or any check-in re-fetches the board.
  useEffect(() => {
    const supabase = getSupabase();
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void refetch(), DEBOUNCE_MS);
    };
    const channel = supabase
      .channel(`board-${groupId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memberships", filter: `group_id=eq.${groupId}` },
        schedule,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, schedule)
      .subscribe();
    return () => {
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [getSupabase, refetch, groupId]);

  // Signed URLs for pending excuse photos come from the server, which checks the viewer shares a group.
  const missingKey = checkins
    .filter(
      (c) =>
        c.type === "excuse" &&
        c.excuse_status === "pending" &&
        c.photo_path &&
        !(c.id in photoUrls),
    )
    .map((c) => c.id)
    .join("|");

  useEffect(() => {
    if (!missingKey) return;
    let cancelled = false;
    const ids = missingKey.split("|");
    void signExcusePhotos(ids)
      .catch(() => ({}) as Record<string, string>)
      .then((urls) => {
        if (cancelled) return;
        // Ids the server would not sign are stored as "" so they are not asked for again.
        const filled = Object.fromEntries(ids.map((id) => [id, urls[id] ?? ""]));
        setPhotoUrls((prev) => ({ ...prev, ...filled }));
      });
    return () => {
      cancelled = true;
    };
  }, [missingKey]);

  const onRule = (checkinId: string, verdict: "approve" | "reject") => {
    setBusyId(checkinId);
    setMessages((m) => {
      const next = { ...m };
      delete next[checkinId];
      return next;
    });
    startTransition(async () => {
      const res = await rule(checkinId, verdict);
      if (!res.ok) setMessages((m) => ({ ...m, [checkinId]: res.message }));
      await refetch();
      setBusyId(null);
    });
  };

  const me = profiles.find((p) => p.id === userId);
  const byUser = new Map(checkins.map((c) => [c.user_id, c]));
  const myRestLeft = me
    ? restLeft(
        { streak: me.streak, restUsed: me.rest_used, weekStart: me.week_start, onWall: me.on_wall },
        today,
      )
    : null;

  return (
    <section aria-label="Board">
      {myRestLeft !== null ? (
        <p className="mb-4 text-sm text-mute">
          Rest days left: <span className="num">{myRestLeft}</span> of {REST_PER_WEEK}
        </p>
      ) : null}

      {profiles.length > 0 ? (
        <ul className="card divide-y divide-line">
          {profiles.map((p) => {
            const c = byUser.get(p.id);
            const { status, label } = statusOf(c);
            const isPendingExcuse = c && c.type === "excuse" && c.excuse_status === "pending";
            const message = c ? messages[c.id] : undefined;
            return (
              <BoardRow
                key={p.id}
                name={p.display_name}
                streak={p.streak}
                status={status}
                statusLabel={label}
                onWall={p.on_wall}
                isYou={p.id === userId}
              >
                {isPendingExcuse || message ? (
                  <>
                    {isPendingExcuse ? (
                      <ExcusePanel
                        name={p.display_name}
                        reason={c.excuse_reason === "injured" ? "injured" : "sick"}
                        note={c.excuse_note ?? ""}
                        photoUrl={photoUrls[c.id] || undefined}
                        // Everyone on this board is in the group; the filer cannot rule on their own excuse.
                        canRule={c.user_id !== userId}
                        onApprove={() => onRule(c.id, "approve")}
                        onCallBs={() => onRule(c.id, "reject")}
                        busy={busyId !== null}
                      />
                    ) : null}
                    {message ? (
                      <p className={`text-sm text-shame ${isPendingExcuse ? "mt-2" : ""}`} role="alert">
                        {message}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </BoardRow>
            );
          })}
        </ul>
      ) : (
        <p className="text-mute">Nobody here yet.</p>
      )}

      {me?.is_admin ? <EndDayButton /> : null}
    </section>
  );
}
