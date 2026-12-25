import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusIcon, UsersThreeIcon } from "@phosphor-icons/react/dist/ssr";
import GroupList, { CreateGroupForm, type GroupSummary } from "@/components/GroupList";
import AppShell from "@/components/ui/AppShell";
import { DEFAULT_TIME_ZONE, openWeekStart } from "@/lib/week";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Friends | Showup" };

interface GroupRow {
  id: string;
  name: string;
  created_at: string;
}

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getUser();
  if (!user) redirect("/login?next=/friends");

  const params = await searchParams;
  const showAll = params.all === "1";
  const showForm = params.new === "1";

  const supabase = await createClient();
  const { data: mine } = await supabase.from("memberships").select("group_id").eq("user_id", user.id);
  const groupIds = (mine ?? []).map((m: { group_id: string }) => m.group_id);

  if (groupIds.length === 1 && !showAll && !showForm) redirect(`/friends/${groupIds[0]}`);

  let groups: GroupSummary[] = [];
  if (groupIds.length > 0) {
    const [{ data: groupRows }, { data: memberRows }] = await Promise.all([
      supabase
        .from("groups")
        .select("id, name, created_at")
        .in("id", groupIds)
        .order("created_at", { ascending: true })
        .returns<GroupRow[]>(),
      supabase
        .from("memberships")
        .select("group_id, user_id, created_at")
        .in("group_id", groupIds)
        .order("created_at", { ascending: true })
        .returns<{ group_id: string; user_id: string; created_at: string }[]>(),
    ]);

    const members = memberRows ?? [];
    const memberIds = [...new Set(members.map((m) => m.user_id))];
    const [{ data: profiles }, { data: pending }] = await Promise.all([
      supabase.from("profiles").select("id, display_name").in("id", memberIds),
      supabase
        .from("checkins")
        .select("user_id")
        .gte("day", openWeekStart(new Date(), DEFAULT_TIME_ZONE))
        .eq("type", "excuse")
        .eq("excuse_status", "pending")
        .in("user_id", memberIds),
    ]);

    const nameOf = new Map((profiles ?? []).map((p: { id: string; display_name: string }) => [p.id, p.display_name]));
    // The viewer can rule on anyone else's pending excuse in a shared group.
    const pendingIds = new Set(
      (pending ?? []).map((c: { user_id: string }) => c.user_id).filter((id) => id !== user.id),
    );

    groups = (groupRows ?? []).map((g) => {
      const ids = members.filter((m) => m.group_id === g.id).map((m) => m.user_id);
      return {
        id: g.id,
        name: g.name,
        memberCount: ids.length,
        memberNames: ids.slice(0, 4).map((id) => nameOf.get(id) ?? "Member"),
        needsRuling: ids.some((id) => pendingIds.has(id)),
      };
    });
  }

  const newGroupButton = (
    <Link href="/friends?all=1&new=1" className="btn btn-ghost btn-sm">
      <PlusIcon size={18} aria-hidden="true" />
      New group
    </Link>
  );

  return (
    <AppShell active="friends" signedIn title="Friends" action={newGroupButton}>
      {groups.length === 0 ? (
        <section className="card flex flex-col items-center px-5 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised text-mute">
            <UsersThreeIcon size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">No groups yet.</h2>
          <p className="mt-1 max-w-[20rem] text-[0.9375rem] text-mute">
            Start one and send the invite link. Friends rule on each other&apos;s excuses.
          </p>
          <div className="mt-6 w-full">
            <CreateGroupForm />
          </div>
        </section>
      ) : (
        <>
          {showForm ? (
            <section className="card mb-4 p-4" aria-label="New group">
              <CreateGroupForm autoFocus />
            </section>
          ) : null}
          <GroupList groups={groups} />
        </>
      )}
    </AppShell>
  );
}
