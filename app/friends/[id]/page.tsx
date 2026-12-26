import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { signExcusePhotos } from "@/app/board/actions";
import Board, { type BoardCheckin, type BoardProfile } from "@/components/Board";
import InviteLink from "@/components/InviteLink";
import AppShell from "@/components/ui/AppShell";
import { isMember, isUuid, memberIdsOf } from "@/lib/groups";
import { boardFilter } from "@/lib/board";
import { todayCentral } from "@/lib/rules";
import { DEFAULT_TIME_ZONE, openWeekStart } from "@/lib/week";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Friends | Showup" };

// Kept in step with the columns Board.tsx re-fetches. (Values exported from a client module
// cannot be imported into a server component, so they are repeated here.)
const PROFILE_COLUMNS = "id, display_name, streak, rest_used, week_start, on_wall, is_admin";
const CHECKIN_COLUMNS = "id, user_id, day, type, source, caption, photo_path, excuse_reason, excuse_note, excuse_status";

/** The site origin for the invite link, from the request host. Empty if it cannot be read. */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host || !/^[a-z0-9.\-:[\]]+$/i.test(host)) return "";
  const forwarded = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  const proto =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https";
  return `${proto}://${host}`;
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/login?next=/friends/${encodeURIComponent(id)}`);
  if (!isUuid(id)) redirect("/friends");

  const supabase = await createClient();
  if (!(await isMember(supabase, id, user.id))) redirect("/friends");

  const [{ data: group }, memberIds, origin] = await Promise.all([
    supabase.from("groups").select("id, name, invite_code").eq("id", id).maybeSingle<{
      id: string;
      name: string;
      invite_code: string;
    }>(),
    memberIdsOf(supabase, id),
    requestOrigin(),
  ]);
  if (!group) redirect("/friends");

  const today = todayCentral();
  const weekStart = openWeekStart(new Date(), DEFAULT_TIME_ZONE);
  const [{ data: profiles }, { data: checkins }] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .in("id", memberIds)
      .order("streak", { ascending: false })
      .order("display_name", { ascending: true })
      .returns<BoardProfile[]>(),
    supabase
      .from("checkins")
      .select(CHECKIN_COLUMNS)
      .or(boardFilter(today, weekStart))
      .in("user_id", memberIds)
      .returns<BoardCheckin[]>(),
  ]);

  // Signed on the server, which re-checks that the viewer shares a group with each filer.
  const pendingWithPhoto = (checkins ?? [])
    .filter((c) => c.type === "excuse" && c.excuse_status === "pending" && c.photo_path)
    .map((c) => c.id);
  const photoUrls = pendingWithPhoto.length > 0 ? await signExcusePhotos(pendingWithPhoto) : {};

  return (
    <AppShell
      active="friends"
      signedIn
      title={group.name}
      action={
        <Link href="/friends?all=1" className="btn btn-ghost btn-sm">
          <ArrowLeftIcon size={18} aria-hidden="true" />
          All groups
        </Link>
      }
    >
      <InviteLink path={`/join/${group.invite_code}`} origin={origin} solo={memberIds.length <= 1} />

      <div className="mt-6">
        <Board
          groupId={group.id}
          userId={user.id}
          today={today}
          weekStart={weekStart}
          initialProfiles={profiles ?? []}
          initialCheckins={checkins ?? []}
          initialPhotoUrls={photoUrls}
        />
      </div>
    </AppShell>
  );
}
