"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseDisplayName } from "@/lib/display-name";
import { hashToken, makeToken } from "@/lib/tracked";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";

export type DisplayNameState = {
  error?: "empty" | "too-long" | "generic";
  saved?: boolean;
};

export async function updateDisplayName(
  _previous: DisplayNameState,
  formData: FormData,
): Promise<DisplayNameState> {
  const user = await getUser();
  if (!user) redirect("/login?next=/settings");

  const parsed = parseDisplayName(String(formData.get("displayName") ?? ""));
  if (!parsed.ok) return { error: parsed.error };

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("profiles")
      .upsert({ id: user.id, display_name: parsed.name }, { onConflict: "id" });
    if (error) return { error: "generic" };
  } catch {
    return { error: "generic" };
  }

  // The board reads profiles. Metadata is only the fallback used when a profile row is missing.
  try {
    const supabase = await createClient();
    await supabase.auth.updateUser({ data: { display_name: parsed.name } });
  } catch {
    // The profile write already succeeded.
  }

  revalidatePath("/settings");
  revalidatePath("/checkin");
  revalidatePath("/workouts");
  revalidatePath("/friends", "layout");
  return { saved: true };
}

export type ConnectWatchResult = { ok: true; token: string } | { ok: false };

/** Makes a new key and returns it once. Only its hash is kept. An earlier key stops working. */
export async function connectWatch(): Promise<ConnectWatchResult> {
  const user = await getUser();
  if (!user) redirect("/login?next=/settings");
  const token = makeToken();
  const { error } = await createAdminClient()
    .from("watch_connections")
    .upsert(
      { user_id: user.id, token_hash: hashToken(token), created_at: new Date().toISOString(), last_used_at: null },
      { onConflict: "user_id" },
    );
  // No revalidate here: the page would redraw while the key is still on screen.
  return error ? { ok: false } : { ok: true, token };
}

export async function disconnectWatch(): Promise<{ ok: boolean }> {
  const user = await getUser();
  if (!user) redirect("/login?next=/settings");
  const { error } = await createAdminClient().from("watch_connections").delete().eq("user_id", user.id);
  if (error) return { ok: false };
  revalidatePath("/settings");
  return { ok: true };
}
