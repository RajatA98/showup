import Nav from "@/components/Nav";
import WallFeed, { type WallRow } from "@/components/WallFeed";
import { SEEDED_WALL } from "@/lib/seed";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Wall of Shame | Showup" };

const COLUMNS = "id, display_name, streak_lost, excuse, evidence, ruling, report_text, hidden, created_at";

export default async function WallPage() {
  const [supabase, user] = await Promise.all([createClient(), getUser()]);

  const [{ data }, { data: profile }] = await Promise.all([
    supabase
      .from("wall_cards")
      .select(COLUMNS)
      .eq("hidden", false)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<WallRow[]>(),
    user
      ? supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const rows: WallRow[] =
    data && data.length > 0
      ? data
      : SEEDED_WALL.map((c, i) => ({
          id: `seed-${i}`,
          display_name: c.name,
          streak_lost: c.streakLost,
          excuse: c.excuse,
          evidence: c.evidence,
          ruling: c.ruling,
          report_text: c.report,
        }));

  return (
    <>
      <main className="mx-auto w-full max-w-[64rem] px-5 pb-28 pt-6 md:px-8 md:pt-10">
        <h1 className="font-display text-6xl font-black leading-none md:text-7xl">Wall of Shame</h1>
        <p className="mt-2 text-mute">Everyone who missed a day.</p>
        <WallFeed initial={rows} isAdmin={profile?.is_admin === true} />
      </main>
      <Nav signedIn={Boolean(user)} />
    </>
  );
}
