import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";

export default async function CheckinPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/checkin");

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("display_name, streak")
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
      .select("display_name, streak")
      .single();
    profile = data;
  }

  if (!profile) throw new Error("Could not load member profile.");

  return (
    <main className="mx-auto flex w-full max-w-[64rem] flex-1 flex-col justify-center px-6 py-16">
      {/* Phase 5 replaces the body of this page with the check-in form. */}
      <h1 className="font-display text-7xl font-black leading-none">
        {profile.streak === 0 ? "Day 0. Start." : `Day ${profile.streak}.`}
      </h1>
      <p className="mt-4 text-xl">{profile.display_name}</p>
      <form action={signOut} className="mt-10">
        <button className="min-h-[52px] border-2 border-white px-6 font-display text-2xl font-black text-white" type="submit">
          Sign out
        </button>
      </form>
    </main>
  );
}
