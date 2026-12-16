import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell from "@/components/ui/AppShell";
import Avatar from "@/components/ui/Avatar";
import Streak from "@/components/ui/Streak";
import CheckinForm from "@/components/CheckinForm";
import TimezoneSync from "@/components/TimezoneSync";
import { restLeft, type Member } from "@/lib/rules";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";
import { backfillDays, calendarDay, timeZoneOrDefault } from "@/lib/week";

export default async function CheckinPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/checkin");

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("display_name, streak, rest_used, week_start, on_wall, timezone")
    .eq("id", user.id)
    .maybeSingle();

  let profile = existing;
  if (!profile) {
    const rawName = user.user_metadata?.display_name;
    const displayName = typeof rawName === "string" ? rawName.trim().slice(0, 20) || "Member" : "Member";
    const admin = createAdminClient();
    const { data } = await admin
      .from("profiles")
      .upsert({ id: user.id, display_name: displayName }, { onConflict: "id" })
      .select("display_name, streak, rest_used, week_start, on_wall, timezone")
      .single();
    profile = data;
  }
  if (!profile) throw new Error("Could not load member profile.");

  const timeZone = timeZoneOrDefault(profile.timezone);
  const now = new Date();
  const today = calendarDay(now, timeZone);
  const openDays = backfillDays(now, timeZone);
  const member: Member = {
    streak: profile.streak,
    restUsed: profile.rest_used,
    weekStart: profile.week_start,
    onWall: profile.on_wall,
  };
  const restDaysLeft = restLeft(member, today);
  const { data: recent } = await supabase
    .from("checkins")
    .select("day, type, excuse_status")
    .eq("user_id", user.id)
    .in("day", [today, ...openDays]);
  const checkin = (recent ?? []).find((row) => row.day === today) ?? null;
  const taken = new Set((recent ?? []).map((row) => row.day as string));
  const missedDays = openDays.filter((day) => !taken.has(day));
  const streak = profile.streak;
  let status = "";
  if (checkin?.type === "gym") status = `Checked in. Day ${streak}.`;
  else if (checkin?.type === "rest") status = `Resting. Day ${streak}.`;
  else if (checkin?.type === "excuse" && checkin.excuse_status === "pending") status = "Excuse filed. Your group will decide.";
  else if (checkin?.type === "excuse" && checkin.excuse_status === "approved") status = "Excuse accepted. Streak kept.";
  else if (checkin?.type === "excuse" && checkin.excuse_status === "rejected") status = "Excuse rejected.";

  return (
    <AppShell active="checkin" signedIn title="Check in">
      <TimezoneSync stored={profile.timezone ?? null} />
      <div className="space-y-4">
        <section className="card flex items-center gap-4 p-4">
          <Avatar name={profile.display_name} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{profile.display_name}</p>
            <div className="mt-1 flex items-center gap-2">
              <Streak days={profile.streak} size="lg" dead={profile.on_wall && !checkin} />
              <span className="text-[0.9375rem]">Day {profile.streak === 0 ? "0. Start." : `${profile.streak}.`}</span>
            </div>
            <p className="mt-1 text-sm text-mute">Rest days left: {restDaysLeft} of 2</p>
          </div>
        </section>

        {profile.on_wall && !checkin && (
          <section className="card space-y-2 p-4">
            <span className="chip chip-shame">On the Wall of Shame</span>
            <p className="text-sm text-mute">Streak: 0. Start again.</p>
          </section>
        )}

        {status ? (
          <section className="card space-y-4 p-4">
            <p>{status}</p>
            <div className="flex gap-3">
              <Link href="/workouts" className="btn btn-secondary btn-sm">See Workouts</Link>
              <Link href="/friends" className="btn btn-secondary btn-sm">Friends</Link>
            </div>
          </section>
        ) : (
          <CheckinForm
            key={`${timeZone}:${today}:${missedDays.join(",")}`}
            userId={user.id}
            restDaysLeft={restDaysLeft}
            today={today}
            timeZone={timeZone}
            missedDays={missedDays}
          />
        )}
        {status && missedDays.length > 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-semibold">Missed a day?</h2>
              <p className="mt-1 text-sm text-mute">A library photo from that day still counts. It stays open until Monday at 8:00am.</p>
            </div>
            <CheckinForm
              key={`backfill:${timeZone}:${missedDays.join(",")}`}
              userId={user.id}
              restDaysLeft={restDaysLeft}
              today={today}
              timeZone={timeZone}
              missedDays={missedDays}
              backfillOnly
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
