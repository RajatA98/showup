import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import ConnectedApps from "@/components/ConnectedApps";
import DisplayNameForm from "@/components/DisplayNameForm";
import AppShell from "@/components/ui/AppShell";
import Avatar from "@/components/ui/Avatar";
import { CONNECTED_APPS } from "@/lib/connected-apps";
import { NAME_MAX } from "@/lib/rules";
import { createAdminClient, createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "Settings | Showup" };

async function loadDisplayName(userId: string, rawName: unknown): Promise<string> {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (existing?.display_name) return existing.display_name;

  const fallback =
    typeof rawName === "string" ? rawName.trim().slice(0, NAME_MAX) || "Member" : "Member";
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .upsert({ id: userId, display_name: fallback }, { onConflict: "id" })
    .select("display_name")
    .single();
  if (!data?.display_name) throw new Error("Could not load member profile.");
  return data.display_name;
}

export default async function SettingsPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/settings");

  const displayName = await loadDisplayName(user.id, user.user_metadata?.display_name);

  return (
    <AppShell active="settings" signedIn title="Settings">
      <div className="space-y-8">
        <section aria-labelledby="account-heading" className="space-y-3">
          <h2 id="account-heading" className="text-lg font-semibold tracking-tight">
            Account
          </h2>
          <div className="card space-y-5 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={displayName} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{displayName}</p>
                {user.email ? <p className="truncate text-sm text-mute">{user.email}</p> : null}
              </div>
            </div>
            <DisplayNameForm name={displayName} />
            <form action={signOut} className="border-t border-line pt-4">
              <button className="btn btn-secondary btn-block" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </section>

        <section aria-labelledby="connections-heading" className="space-y-3">
          <div>
            <h2 id="connections-heading" className="text-lg font-semibold tracking-tight">
              Connected apps
            </h2>
            <p className="mt-1 text-sm text-mute">
              Workouts from a watch or phone can post here later.
            </p>
          </div>
          <ConnectedApps apps={CONNECTED_APPS} />
        </section>
      </div>
    </AppShell>
  );
}
