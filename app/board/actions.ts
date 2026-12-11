"use server";

import { revalidatePath } from "next/cache";
import { writeReport } from "@/lib/report";
import { applyMiss, buildCard, todayCentral, type Member } from "@/lib/rules";
import { createAdminClient, getUser } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; message: string };
export type EndDayResult = { ok: true; count: number } | { ok: false; message: string };

interface ProfileRow {
  id: string;
  display_name: string;
  streak: number;
  rest_used: number;
  week_start: string;
  on_wall: boolean;
  is_admin: boolean;
}

const PROFILE_COLUMNS = "id, display_name, streak, rest_used, week_start, on_wall, is_admin";
const NOT_ALLOWED = "Not allowed.";
const FAILED = "Could not save. Try again.";

function toMember(p: ProfileRow): Member {
  return { streak: p.streak, restUsed: p.rest_used, weekStart: p.week_start, onWall: p.on_wall };
}

function revalidateAll() {
  revalidatePath("/board");
  revalidatePath("/wall");
  revalidatePath("/checkin");
}

type Admin = ReturnType<typeof createAdminClient>;

/** Streak to 0, onto the wall, and a card posted. */
async function postMiss(
  admin: Admin,
  profile: ProfileRow,
  miss: { kind: "no_show" } | { kind: "rejected"; reason: "sick" | "injured"; note: string },
): Promise<boolean> {
  const { member, streakLost } = applyMiss(toMember(profile));
  const { error: updateError } = await admin
    .from("profiles")
    .update({ streak: member.streak, on_wall: member.onWall })
    .eq("id", profile.id);
  if (updateError) return false;

  const reason = miss.kind === "rejected" ? miss.reason : undefined;
  const note = miss.kind === "rejected" ? miss.note : undefined;
  const report = await writeReport({
    name: profile.display_name,
    kind: miss.kind,
    reason,
    note,
    streakLost,
  });
  const card = buildCard({
    name: profile.display_name,
    streakLost,
    kind: miss.kind,
    reason,
    note,
    report,
  });
  const { error: insertError } = await admin.from("wall_cards").insert({
    user_id: profile.id,
    display_name: card.name,
    day: todayCentral(),
    streak_lost: card.streakLost,
    excuse: card.excuse,
    evidence: card.evidence,
    ruling: card.ruling,
    report_text: card.report,
  });
  return !insertError;
}

async function isAdmin(admin: Admin, userId: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return data?.is_admin === true;
}

/** Approve or reject a pending excuse. The first ruling is final; nobody rules on their own. */
export async function rule(checkinId: string, verdict: "approve" | "reject"): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in first." };
  if (typeof checkinId !== "string" || (verdict !== "approve" && verdict !== "reject")) {
    return { ok: false, message: FAILED };
  }

  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("checkins")
    .update({
      excuse_status: verdict === "approve" ? "approved" : "rejected",
      decided_by: user.id,
    })
    .eq("id", checkinId)
    .eq("type", "excuse")
    .eq("excuse_status", "pending")
    .neq("user_id", user.id)
    .select("id, user_id, excuse_reason, excuse_note");

  if (error) return { ok: false, message: FAILED };
  const row = rows?.[0];
  if (!row) return { ok: false, message: "Already ruled." };

  if (verdict === "reject") {
    const { data: profile } = await admin
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", row.user_id)
      .maybeSingle<ProfileRow>();
    if (!profile) return { ok: false, message: FAILED };
    const posted = await postMiss(admin, profile, {
      kind: "rejected",
      reason: row.excuse_reason === "injured" ? "injured" : "sick",
      note: row.excuse_note ?? "",
    });
    if (!posted) return { ok: false, message: FAILED };
  }

  revalidateAll();
  return { ok: true };
}

/** Admin: everyone with no check-in today misses. Pressing twice does not post twice. */
export async function endDay(): Promise<EndDayResult> {
  const user = await getUser();
  if (!user) return { ok: false, message: NOT_ALLOWED };
  const admin = createAdminClient();
  if (!(await isAdmin(admin, user.id))) return { ok: false, message: NOT_ALLOWED };

  const today = todayCentral();
  const [{ data: profiles, error: pErr }, { data: checkins, error: cErr }] = await Promise.all([
    admin.from("profiles").select(PROFILE_COLUMNS).returns<ProfileRow[]>(),
    admin.from("checkins").select("user_id").eq("day", today),
  ]);
  if (pErr || cErr || !profiles) return { ok: false, message: FAILED };

  const checkedIn = new Set((checkins ?? []).map((c: { user_id: string }) => c.user_id));
  const missed = profiles.filter(
    (p) => !checkedIn.has(p.id) && !(p.on_wall && p.streak === 0),
  );

  const results = await Promise.all(missed.map((p) => postMiss(admin, p, { kind: "no_show" })));
  const count = results.filter(Boolean).length;

  revalidateAll();
  return { ok: true, count };
}

/** Admin: take a card off the Wall of Shame. */
export async function hideCard(cardId: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, message: NOT_ALLOWED };
  const admin = createAdminClient();
  if (!(await isAdmin(admin, user.id))) return { ok: false, message: NOT_ALLOWED };
  if (typeof cardId !== "string") return { ok: false, message: FAILED };

  const { error } = await admin.from("wall_cards").update({ hidden: true }).eq("id", cardId);
  if (error) return { ok: false, message: FAILED };

  revalidatePath("/wall");
  return { ok: true };
}
