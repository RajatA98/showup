import "server-only";

import type { WorkoutPostData } from "@/components/WorkoutPost";
import { createAdminClient } from "@/lib/supabase/server";

function formatWhen(value: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export async function getPublicWorkouts(limit = 30): Promise<WorkoutPostData[]> {
  try {
    const admin = createAdminClient();
    const { data: checkins, error } = await admin
      .from("checkins")
      .select("id, user_id, photo_path, caption, created_at, backfilled")
      .eq("type", "gym")
      .eq("is_public", true)
      .eq("hidden", false)
      .not("photo_path", "is", null)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !checkins?.length) return [];

    const userIds = [...new Set(checkins.map((item) => item.user_id))];
    const [{ data: profiles, error: profileError }, { data: signed, error: signedError }] = await Promise.all([
      admin.from("profiles").select("id, display_name, streak").in("id", userIds),
      admin.storage.from("checkins").createSignedUrls(
        checkins.map((item) => item.photo_path as string),
        3600,
      ),
    ]);
    if (profileError || signedError || !profiles || !signed) return [];

    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    const urlByPath = new Map(signed.map((item) => [item.path, item.signedUrl]));
    return checkins.flatMap((item) => {
      const profile = profileById.get(item.user_id);
      const photoUrl = item.photo_path ? urlByPath.get(item.photo_path) : null;
      if (!profile || !photoUrl) return [];
      return [{
        id: item.id,
        name: profile.display_name,
        streak: profile.streak,
        photoUrl,
        caption: item.caption,
        when: formatWhen(item.created_at),
        backfilled: item.backfilled === true,
      }];
    });
  } catch {
    return [];
  }
}
