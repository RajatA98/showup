import Link from "next/link";
import { redirect } from "next/navigation";
import { joinGroup } from "@/app/friends/actions";
import AppShell from "@/components/ui/AppShell";
import { isMember, normalizeInviteCode } from "@/lib/groups";
import { createAdminClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Join | Showup" };

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ code: raw }, query] = await Promise.all([params, searchParams]);
  const code = normalizeInviteCode(raw);

  const user = await getUser();
  if (!user) {
    // Most invitees are new, so send them to sign-up. The next value stays a relative path.
    redirect(code ? `/signup?next=/join/${code}` : "/signup");
  }

  // Groups are only readable by their members, so the server looks the code up.
  let group: { id: string; name: string } | null = null;
  if (code) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("groups")
      .select("id, name")
      .eq("invite_code", code)
      .maybeSingle<{ id: string; name: string }>();
    group = data;
    if (group && (await isMember(admin, group.id, user.id))) redirect(`/friends/${group.id}`);
  }

  return (
    <AppShell active="friends" signedIn title="Friends">
      <section className="card p-5">
        {group && code ? (
          <>
            <h2 className="break-words text-lg font-semibold tracking-tight">Join {group.name}?</h2>
            <p className="mt-1 text-[0.9375rem] text-mute">
              Its members will see your streak and check-ins, and rule on your excuses.
            </p>
            {query.failed === "1" ? (
              <p className="mt-3 text-sm text-shame" role="alert">
                Could not join the group. Try again.
              </p>
            ) : null}
            <form action={joinGroup} className="mt-5 flex gap-3">
              <input type="hidden" name="code" value={code} />
              <button type="submit" className="btn btn-primary">
                Join group
              </button>
              <Link href="/friends" className="btn btn-secondary">
                Not now
              </Link>
            </form>
          </>
        ) : (
          <>
            <p className="text-[0.9375rem] font-medium">That invite link is not valid.</p>
            <Link href="/friends" className="btn btn-secondary btn-sm mt-4">
              Go to Friends
            </Link>
          </>
        )}
      </section>
    </AppShell>
  );
}
