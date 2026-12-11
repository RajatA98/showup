import { redirect } from "next/navigation";
import Board, { type BoardCheckin, type BoardProfile } from "@/components/Board";
import Nav from "@/components/Nav";
import { todayCentral } from "@/lib/rules";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Friends | Showup" };

// Kept in step with the columns Board.tsx re-fetches. (Values exported from a client module
// cannot be imported into a server component, so they are repeated here.)
const PROFILE_COLUMNS = "id, display_name, streak, rest_used, week_start, on_wall, is_admin";
const CHECKIN_COLUMNS = "id, user_id, type, photo_path, excuse_reason, excuse_note, excuse_status";

export default async function BoardPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/board");

  const supabase = await createClient();
  const today = todayCentral();

  const [{ data: profiles }, { data: checkins }] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .order("streak", { ascending: false })
      .order("display_name", { ascending: true })
      .returns<BoardProfile[]>(),
    supabase
      .from("checkins")
      .select(CHECKIN_COLUMNS)
      .eq("day", today)
      .returns<BoardCheckin[]>(),
  ]);

  return (
    <>
      <Board
        userId={user.id}
        today={today}
        initialProfiles={profiles ?? []}
        initialCheckins={checkins ?? []}
      />
      <Nav />
    </>
  );
}
