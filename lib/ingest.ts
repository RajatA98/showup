import type { SupabaseClient } from "@supabase/supabase-js";
import { hashToken, parseWorkouts, qualifies, trackedDay, workoutLabel } from "./tracked";
import { timeZoneOrDefault } from "./week";

export type WorkoutOutcome =
  | "checked_in"
  | "already_posted"
  | "duplicate"
  | "daily_limit"
  | "too_short"
  | "day_closed";

export type IngestResponse =
  | { status: 200; body: { ok: true; results: WorkoutOutcome[] } }
  | { status: 400 | 401 | 500; body: { ok: false; message: string } };

/** Saves workouts for the member who owns the token. `admin` must be the server's client. */
export async function ingest(
  admin: SupabaseClient,
  token: string | null,
  body: unknown,
  now: Date = new Date(),
): Promise<IngestResponse> {
  const failed: IngestResponse = { status: 500, body: { ok: false, message: "Could not save. Try again." } };
  const refused: IngestResponse = { status: 401, body: { ok: false, message: "This key does not work. Connect again in Settings." } };
  if (!token) return refused;

  const { data: connection, error } = await admin
    .from("watch_connections")
    .select("user_id, profiles(timezone)")
    .eq("token_hash", hashToken(token))
    .maybeSingle<{ user_id: string; profiles: { timezone: string | null } | null }>();
  if (error) return failed;
  if (!connection) return refused;

  const parsed = parseWorkouts(body);
  if (!parsed.ok) return { status: 400, body: { ok: false, message: parsed.message } };

  const timeZone = timeZoneOrDefault(connection.profiles?.timezone);
  const results: WorkoutOutcome[] = [];
  for (const workout of parsed.workouts) {
    if (!qualifies(workout)) {
      results.push("too_short");
      continue;
    }
    const target = trackedDay(workout.startedAt, now, timeZone);
    if (!target.ok) {
      results.push("day_closed");
      continue;
    }
    const { data, error: saveError } = await admin.rpc("record_tracked_workout", {
      p_user_id: connection.user_id,
      p_source: workout.source,
      p_activity_type: workout.activityType,
      p_started_at: workout.startedAt,
      p_ended_at: workout.endedAt,
      p_day: target.day,
      p_backfilled: target.backfilled,
      p_caption: workoutLabel(workout),
    });
    // Sending again is safe: anything already saved comes back as a duplicate.
    if (saveError) return failed;
    results.push(data as WorkoutOutcome);
  }

  await admin
    .from("watch_connections")
    .update({ last_used_at: now.toISOString() })
    .eq("user_id", connection.user_id);
  return { status: 200, body: { ok: true, results } };
}
