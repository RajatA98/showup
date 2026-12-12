import Link from "next/link";
import { redirect } from "next/navigation";
import { BarbellIcon } from "@phosphor-icons/react/dist/ssr";
import AppShell from "@/components/ui/AppShell";
import WorkoutPost from "@/components/WorkoutPost";
import { getPublicWorkouts } from "@/lib/workouts";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function WorkoutsPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/workouts");

  const posts = await getPublicWorkouts();

  return (
    <AppShell active="workouts" signedIn title="Workouts">
      <div className="space-y-4">
        {posts.length === 0 ? (
          <section className="card flex flex-col items-center px-5 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised text-mute">
              <BarbellIcon size={22} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold">No workouts yet.</h2>
            <p className="mt-1 max-w-[20rem] text-[0.9375rem] text-mute">
              Public gym posts show up here. Check in with a photo to be the first.
            </p>
            <Link href="/checkin" className="btn btn-primary mt-6">
              Check in
            </Link>
          </section>
        ) : (
          posts.map((post, index) => <WorkoutPost key={post.id} post={post} priority={index === 0} />)
        )}
      </div>
    </AppShell>
  );
}
