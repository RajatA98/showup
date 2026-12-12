import { redirect } from "next/navigation";
import WallFeed, { type WallRow } from "@/components/WallFeed";
import AppShell from "@/components/ui/AppShell";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Wall of Shame | Showup" };

const COLUMNS = "id, display_name, streak_lost, excuse, evidence, ruling, report_text, hidden, created_at";

export default async function WallPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/wall");

  const supabase = await createClient();
  const [{ data }, { data: profile }] = await Promise.all([
    supabase
      .from("wall_cards")
      .select(COLUMNS)
      .eq("hidden", false)
      .not("user_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<WallRow[]>(),
    supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle(),
  ]);

  return (
    <AppShell active="wall" signedIn title="Wall of Shame">
      <p className="-mt-2 text-[0.9375rem] text-mute">Everyone who missed a day.</p>
      <WallFeed initial={data ?? []} isAdmin={profile?.is_admin === true} />
    </AppShell>
  );
}
