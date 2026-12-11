"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { endDay, rule } from "@/app/board/actions";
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

// Kept in step with app/board/page.tsx.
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
    <section className="mt-10 border-t-2 border-line pt-6" aria-label="Admin">
      <p className="font-display text-sm font-black uppercase tracking-wider text-mute">Admin</p>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={`font-display mt-3 inline-flex min-h-[52px] w-full items-center justify-center px-6 text-xl font-black disabled:opacity-50 sm:w-auto ${
          armed ? "bg-shame text-paper" : "border-2 border-paper text-paper"
        }`}
      >
        {pending ? "Ending the day" : armed ? "Tap again to end the day" : "End day"}
      </button>
      {message ? (
        <p className="mt-2 text-mute" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}

export default function Board({
  userId,
  today,
  initialProfiles,
  initialCheckins,
}: {
  userId: string;
  today: string;
  initialProfiles: BoardProfile[];
  initialCheckins: BoardCheckin[];
}) {
  const [profiles, setProfiles] = useState<BoardProfile[]>(initialProfiles);
  const [checkins, setCheckins] = useState<BoardCheckin[]>(initialCheckins);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [, startTransition] = useTransition();
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  const getSupabase = useCallback(() => {
    if (!supabaseRef.current) supabaseRef.current = createClient();
    return supabaseRef.current;
  }, []);

  const refetch = useCallback(async () => {
    const supabase = getSupabase();
    const [p, c] = await Promise.all([
      supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .order("streak", { ascending: false })
        .order("display_name", { ascending: true })
        .returns<BoardProfile[]>(),
      supabase.from("checkins").select(CHECKIN_COLUMNS).eq("day", today).returns<BoardCheckin[]>(),
    ]);
    if (!p.error && p.data) setProfiles(p.data);
    if (!c.error && c.data) setCheckins(c.data);
  }, [getSupabase, today]);

  // Live: any change to profiles or check-ins re-fetches both lists.
  useEffect(() => {
    const supabase = getSupabase();
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void refetch(), DEBOUNCE_MS);
    };
    const channel = supabase
      .channel("board")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, schedule)
      .subscribe();
    return () => {
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [getSupabase, refetch]);

  // Signed URLs for pending excuse photos (the bucket is private).
  const pendingPaths = checkins
    .filter((c) => c.type === "excuse" && c.excuse_status === "pending" && c.photo_path)
    .map((c) => c.photo_path as string);
  const missingKey = pendingPaths.filter((p) => !(p in photoUrls)).join("|");

  useEffect(() => {
    if (!missingKey) return;
    let cancelled = false;
    const supabase = getSupabase();
    const paths = missingKey.split("|");
    void Promise.all(
      paths.map(async (path) => {
        const { data } = await supabase.storage.from("checkins").createSignedUrl(path, 3600);
        return [path, data?.signedUrl ?? ""] as const;
      }),
    ).then((entries) => {
      if (cancelled) return;
      setPhotoUrls((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
    return () => {
      cancelled = true;
    };
  }, [missingKey, getSupabase]);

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
    <main className="mx-auto w-full max-w-2xl px-5 pb-28 pt-6 md:pt-10">
      <h1 className="font-display text-6xl font-black leading-none">Friends</h1>
      {myRestLeft !== null ? (
        <p className="mt-2 text-mute">
          Rest days left: {myRestLeft} of {REST_PER_WEEK}
        </p>
      ) : null}

      <ul className="mt-6 border-t-2 border-line">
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
                      photoUrl={c.photo_path ? photoUrls[c.photo_path] || undefined : undefined}
                      canRule={c.user_id !== userId}
                      onApprove={() => onRule(c.id, "approve")}
                      onCallBs={() => onRule(c.id, "reject")}
                      busy={busyId !== null}
                    />
                  ) : null}
                  {message ? (
                    <p className={isPendingExcuse ? "mt-2 text-shame" : "text-shame"} role="alert">
                      {message}
                    </p>
                  ) : null}
                </>
              ) : null}
            </BoardRow>
          );
        })}
      </ul>

      {profiles.length === 0 ? <p className="mt-6 text-mute">Nobody here yet.</p> : null}

      {me?.is_admin ? <EndDayButton /> : null}
    </main>
  );
}
