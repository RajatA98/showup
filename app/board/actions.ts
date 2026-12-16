"use server";

import { revalidatePath } from "next/cache";
import { isUuid, sharesGroup } from "@/lib/groups";
import { createAdminClient, getUser } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; message: string };

const NOT_ALLOWED = "Not allowed.";
const FAILED = "Could not save. Try again.";

function revalidateAll() {
  revalidatePath("/friends", "layout");
  revalidatePath("/wall");
  revalidatePath("/checkin");
}

type Admin = ReturnType<typeof createAdminClient>;

async function isAdmin(admin: Admin, userId: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return data?.is_admin === true;
}

/** Approve or reject a pending excuse. The first ruling is final; nobody rules on their own. */
export async function rule(checkinId: string, verdict: "approve" | "reject"): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in first." };
  if (!isUuid(checkinId) || (verdict !== "approve" && verdict !== "reject")) {
    return { ok: false, message: FAILED };
  }

  const admin = createAdminClient();

  // Only someone who shares a group with the filer may rule.
  const { data: target } = await admin
    .from("checkins")
    .select("user_id")
    .eq("id", checkinId)
    .eq("type", "excuse")
    .maybeSingle<{ user_id: string }>();
  if (!target) return { ok: false, message: "Already ruled." };
  if (target.user_id === user.id || !(await sharesGroup(admin, user.id, target.user_id))) {
    return { ok: false, message: "Only friends in the same group can rule." };
  }

  // The single guarded update: still pending, not your own. The first ruling is final.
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
    .select("id");

  if (error) return { ok: false, message: FAILED };
  const row = rows?.[0];
  if (!row) return { ok: false, message: "Already ruled." };

  // The ruling is recorded now. The wall card and the streak reset wait for Monday
  // morning, when the previous week is closed. A rejected day does not cover that day.
  revalidateAll();
  return { ok: true };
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

/**
 * Short-lived signed URLs for pending excuse photos, keyed by check-in id.
 * Only signed for a viewer who shares a group with the filer. The bucket is private.
 */
export async function signExcusePhotos(checkinIds: string[]): Promise<Record<string, string>> {
  const user = await getUser();
  if (!user || !Array.isArray(checkinIds)) return {};
  const ids = checkinIds.filter(isUuid).slice(0, 50);
  if (ids.length === 0) return {};

  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("checkins")
    .select("id, user_id, photo_path")
    .in("id", ids)
    .eq("type", "excuse")
    .not("photo_path", "is", null)
    .returns<{ id: string; user_id: string; photo_path: string }[]>();
  if (!rows || rows.length === 0) return {};

  const { data: mine } = await admin.from("memberships").select("group_id").eq("user_id", user.id);
  const groupIds = (mine ?? []).map((m: { group_id: string }) => m.group_id);
  if (groupIds.length === 0) return {};
  const { data: mates } = await admin
    .from("memberships")
    .select("user_id")
    .in("group_id", groupIds)
    .in("user_id", [...new Set(rows.map((r) => r.user_id))]);
  const allowed = new Set((mates ?? []).map((m: { user_id: string }) => m.user_id));

  const entries = await Promise.all(
    rows
      .filter((r) => allowed.has(r.user_id))
      .map(async (r) => {
        const { data } = await admin.storage.from("checkins").createSignedUrl(r.photo_path, 3600);
        return [r.id, data?.signedUrl ?? ""] as const;
      }),
  );
  return Object.fromEntries(entries.filter(([, url]) => url));
}
