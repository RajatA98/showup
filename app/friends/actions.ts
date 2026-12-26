"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { GROUP_NAME_MAX, makeInviteCode, normalizeInviteCode } from "@/lib/groups";
import { createAdminClient, getUser } from "@/lib/supabase/server";

export type CreateGroupState = { error?: string };

const FAILED = "Could not create the group. Try again.";

/** Creates a group with a fresh invite code and makes the creator its first member. */
export async function createGroup(_prev: CreateGroupState, formData: FormData): Promise<CreateGroupState> {
  const user = await getUser();
  if (!user) return { error: "Sign in first." };

  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { error: "Give the group a name." };
  if (name.length > GROUP_NAME_MAX) return { error: `Keep the name to ${GROUP_NAME_MAX} characters.` };

  const admin = createAdminClient();

  // Retry once if the random invite code is already taken.
  let groupId: string | null = null;
  for (let attempt = 0; attempt < 2 && !groupId; attempt++) {
    const { data, error } = await admin
      .from("groups")
      .insert({ name, invite_code: makeInviteCode(), created_by: user.id })
      .select("id")
      .single();
    if (data) groupId = data.id as string;
    else if (error?.code !== "23505") return { error: FAILED };
  }
  if (!groupId) return { error: FAILED };

  const { error: memberError } = await admin.from("memberships").insert({ group_id: groupId, user_id: user.id });
  if (memberError) {
    await admin.from("groups").delete().eq("id", groupId);
    return { error: FAILED };
  }

  revalidatePath("/friends", "layout");
  redirect(`/friends/${groupId}`);
}

/** Joins the group an invite code belongs to. Only runs when the person taps Join. */
export async function joinGroup(formData: FormData): Promise<void> {
  const code = normalizeInviteCode(String(formData.get("code") ?? ""));
  const user = await getUser();
  if (!user) redirect(code ? `/signup?next=/join/${code}` : "/signup");
  if (!code) redirect("/friends");

  const admin = createAdminClient();
  const { data: group } = await admin.from("groups").select("id").eq("invite_code", code).maybeSingle<{ id: string }>();
  if (!group) redirect(`/join/${code}`);
  const { error } = await admin
    .from("memberships")
    .upsert({ group_id: group.id, user_id: user.id }, { onConflict: "group_id,user_id", ignoreDuplicates: true });
  if (error) redirect(`/join/${code}?failed=1`);
  revalidatePath("/friends", "layout");
  redirect(`/friends/${group.id}`);
}
