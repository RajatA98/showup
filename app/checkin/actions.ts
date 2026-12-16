"use server";

import { revalidatePath } from "next/cache";
import { exifCalendarDay, libraryPhotoError } from "@/lib/photo-date";
import { applyCheckin, clip, todayCentral, type CheckinType, type ExcuseReason, type Member } from "@/lib/rules";
import { createAdminClient, getUser } from "@/lib/supabase/server";

export type CheckInInput = {
  type: string;
  photoPath?: string;
  caption?: string;
  reason?: string;
  note?: string;
  isPublic?: boolean;
  /** Camera shots skip the date check. Library photos must be from today. */
  source?: "camera" | "library";
  /** Library photos: the capture day read before the JPEG was compressed. */
  capturedOn?: string;
};
export type CheckInResult = { ok: true } | { ok: false; message: string };

const failure = (message = "That did not work. Try again."): CheckInResult => ({ ok: false, message });

export async function checkIn(input: CheckInInput): Promise<CheckInResult> {
  const user = await getUser();
  if (!user) return failure("Sign in first.");
  if (input.type !== "gym" && input.type !== "rest" && input.type !== "excuse") return failure();
  const type = input.type as CheckinType;
  if ((type === "gym" || type === "excuse") &&
      (!input.photoPath?.startsWith(`${user.id}/`) || !input.photoPath.endsWith(".jpg"))) return failure();
  const today = todayCentral();
  if ((type === "gym" || type === "excuse") && input.source === "library") {
    const message = libraryPhotoError(exifCalendarDay(input.capturedOn), today);
    if (message) return failure(message);
  }
  if (type === "excuse" &&
      ((input.reason !== "sick" && input.reason !== "injured") || !clip(input.note ?? "", 80))) return failure();

  try {
    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("streak, rest_used, week_start, on_wall")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError || !profile) return failure();
    const member: Member = {
      streak: profile.streak,
      restUsed: profile.rest_used,
      weekStart: profile.week_start,
      onWall: profile.on_wall,
    };
    const result = applyCheckin(member, type, today);
    if (!result.ok) return failure("No rest days left this week.");

    const { error: insertError } = await admin.from("checkins").insert({
      user_id: user.id,
      day: today,
      type,
      photo_path: input.photoPath ?? null,
      is_public: type === "gym" && input.isPublic === true,
      caption: type === "gym" ? clip(input.caption ?? "", 140) || null : null,
      excuse_reason: type === "excuse" ? input.reason as ExcuseReason : null,
      excuse_note: type === "excuse" ? clip(input.note ?? "", 80) : null,
      excuse_status: type === "excuse" ? "pending" : null,
    });
    if (insertError) {
      if (insertError.code === "23505") return failure("Already checked in today.");
      return failure();
    }

    const updated = result.member;
    const { error: updateError } = await admin.from("profiles").update({
      streak: updated.streak,
      rest_used: updated.restUsed,
      week_start: updated.weekStart,
      on_wall: updated.onWall,
    }).eq("id", user.id);
    if (updateError) return failure();
    revalidatePath("/checkin");
    revalidatePath("/workouts");
    revalidatePath("/friends", "layout");
    return { ok: true };
  } catch {
    return failure();
  }
}
