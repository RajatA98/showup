import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import CheckinForm from "@/components/CheckinForm";
import Nav from "@/components/Nav";
import { restLeft, todayCentral, type Member } from "@/lib/rules";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";

export default async function CheckinPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/checkin");

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("display_name, streak, rest_used, week_start, on_wall")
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
      .select("display_name, streak, rest_used, week_start, on_wall")
      .single();
    profile = data;
  }
  if (!profile) throw new Error("Could not load member profile.");

  const today = todayCentral();
  const member: Member = {
    streak: profile.streak,
    restUsed: profile.rest_used,
    weekStart: profile.week_start,
    onWall: profile.on_wall,
  };
  const { data: checkin } = await supabase
    .from("checkins")
    .select("type, excuse_status")
    .eq("user_id", user.id)
    .eq("day", today)
    .maybeSingle();
  const streak = profile.streak;
  let status = "";
  if (checkin?.type === "gym") status = `Checked in. Day ${streak}.`;
  else if (checkin?.type === "rest") status = `Resting. Day ${streak}.`;
  else if (checkin?.type === "excuse" && checkin.excuse_status === "pending") status = "Excuse filed. Your group will decide.";
  else if (checkin?.type === "excuse" && checkin.excuse_status === "approved") status = "Excuse accepted. Streak kept.";
  else if (checkin?.type === "excuse" && checkin.excuse_status === "rejected") status = "Excuse rejected.";

  return (
    <main className="mx-auto flex w-full max-w-[64rem] flex-1 flex-col justify-center px-6 pt-10 pb-28">
      <h1 className="font-display text-7xl font-black leading-none text-gold">
        {profile.streak === 0 ? "Day 0. Start." : `Day ${profile.streak}.`} 🔥
      </h1>
      <p className="mt-4 text-xl">{profile.display_name}</p>
      <p className="statline mt-6"><span>Rest days left</span><span className="leader" /><span>{restLeft(member, today)} of 2</span></p>
      {status ? <p className="mt-8">{status}</p> : <>
        {profile.on_wall && <p className="mt-8 text-shame">On the Wall of Shame. Streak: 0. Start again.</p>}
        <CheckinForm userId={user.id} restDaysLeft={restLeft(member, today)} />
      </>}
      <form action={signOut} className="mt-10">
        <button className="min-h-[52px] border-2 border-white px-6 font-display text-2xl font-black text-white" type="submit">Sign out</button>
      </form>
      <Nav />
    </main>
  );
}
