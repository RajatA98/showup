import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell from "@/components/ui/AppShell";
import { normalizeInviteCode } from "@/lib/groups";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Join | Showup" };

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeInviteCode(raw);

  const user = await getUser();
  if (!user) {
    // Most invitees are new, so send them to sign-up. The next value stays a relative path.
    redirect(code ? `/signup?next=/join/${code}` : "/signup");
  }

  let groupId: string | null = null;
  if (code) {
    const supabase = await createClient();
    const { data: group } = await supabase
      .from("groups")
      .select("id")
      .eq("invite_code", code)
      .maybeSingle<{ id: string }>();
    groupId = group?.id ?? null;
  }

  if (groupId) {
    const admin = createAdminClient();
    const { error } = await admin
      .from("memberships")
      .upsert({ group_id: groupId, user_id: user.id }, { onConflict: "group_id,user_id", ignoreDuplicates: true });
    if (!error) redirect(`/friends/${groupId}`);
  }

  return (
    <AppShell active="friends" signedIn title="Friends">
      <section className="card p-5">
        <p className="text-[0.9375rem] font-medium">
          {groupId ? "Could not join the group. Try again." : "That invite link is not valid."}
        </p>
        <Link href="/friends" className="btn btn-secondary btn-sm mt-4">
          Go to Friends
        </Link>
      </section>
    </AppShell>
  );
}
