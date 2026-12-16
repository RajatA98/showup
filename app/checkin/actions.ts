"use server";

import { revalidatePath } from "next/cache";
import { applyCheckin, clip, type CheckinType, type ExcuseReason, type Member } from "@/lib/rules";
import { createAdminClient, getUser } from "@/lib/supabase/server";
import {
  calendarDay,
  checkChosenDay,
  timeZoneOrDefault,
  validTimeZone,
  type PhotoSource,
} from "@/lib/week";

export type CheckInInput = {
  type: string;
  photoPath?: string;
  caption?: string;
  reason?: string;
  note?: string;
  isPublic?: boolean;
  /** Camera is only for today. A past day uses a library photo, with no date check. */
  source?: PhotoSource;
  /** Chosen check-in day (YYYY-MM-DD). Defaults to today. */
  day?: string;
  timeZone?: string;
};
export type CheckInResult = { ok: true } | { ok: false; message: string };

const failure = (message = "That did not work. Try again."): CheckInResult => ({ ok: false, message });

/** Saves the device timezone. America/Chicago is used until one is stored. */
export async function rememberTimezone(timeZone: string): Promise<void> {
  if (!validTimeZone(timeZone)) return;
  const user = await getUser();
  if (!user) return;
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("profiles").update({ timezone: timeZone }).eq("id", user.id);
    if (error) return;
    revalidatePath("/checkin");
  } catch {
    // The column arrives with the migration. Until then, Monday uses Chicago.
  }
}

export async function checkIn(input: CheckInInput): Promise<CheckInResult> {
  const user = await getUser();
  if (!user) return failure("Sign in first.");
  if (input.type !== "gym" && input.type !== "rest" && input.type !== "excuse") return failure();
  const type = input.type as CheckinType;
  if ((type === "gym" || type === "excuse") &&
      (!input.photoPath?.startsWith(`${user.id}/`) || !input.photoPath.endsWith(".jpg"))) return failure();
  const timeZone = timeZoneOrDefault(input.timeZone);
  const now = new Date();
  const today = calendarDay(now, timeZone);
  const source: PhotoSource = input.source === "library" ? "library" : "camera";
  const chosen = checkChosenDay(typeof input.day === "string" ? input.day : today, now, timeZone);
  if (!chosen.ok) return failure(chosen.message);
  if (chosen.backfilled && source === "camera" && (type === "gym" || type === "excuse")) {
    return failure("Choose a photo from your library for a past day.");
  }
  const targetDay = chosen.day;
  const backfilled = chosen.backfilled;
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
    // Week math uses today, not the backfilled day, so a late post cannot rewind rest days.
    const result = applyCheckin(member, type, today);
    if (!result.ok) return failure("No rest days left this week.");

    const { error: insertError } = await admin.from("checkins").insert({
      user_id: user.id,
      day: targetDay,
      type,
      photo_path: input.photoPath ?? null,
      is_public: type === "gym" && input.isPublic === true,
      caption: type === "gym" ? clip(input.caption ?? "", 140) || null : null,
      excuse_reason: type === "excuse" ? input.reason as ExcuseReason : null,
      excuse_note: type === "excuse" ? clip(input.note ?? "", 80) : null,
      excuse_status: type === "excuse" ? "pending" : null,
      backfilled,
    });
    if (insertError) {
      if (insertError.code === "23505") {
        return failure(backfilled ? "Already checked in for that day." : "Already checked in today.");
      }
      return failure();
    }

    const updated = result.member;
    const { error: updateError } = await admin.from("profiles").update({
      streak: updated.streak,
      rest_used: updated.restUsed,
      week_start: updated.weekStart,
      on_wall: updated.onWall,
      timezone: timeZone,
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
