import Link from "next/link";
import AppShell from "@/components/ui/AppShell";
import WorkoutPost from "@/components/WorkoutPost";
import { SEEDED_WORKOUTS } from "@/lib/seed-workouts";
import { getPublicWorkouts } from "@/lib/workouts";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function WorkoutsPage() {
  const [user, publicPosts] = await Promise.all([getUser(), getPublicWorkouts()]);
  const posts = [...publicPosts, ...SEEDED_WORKOUTS];

  return (
    <AppShell active="workouts" signedIn={Boolean(user)} title="Workouts">
      <div className="space-y-4">
        {!user && (
          <section className="card flex items-center justify-between gap-3 p-4">
            <p className="text-[0.9375rem] font-medium">Post yours. Start a streak.</p>
            <Link href="/signup" className="btn btn-primary btn-sm">Sign up</Link>
          </section>
        )}
        {posts.map((post, index) => <WorkoutPost key={post.id} post={post} priority={index === 0} />)}
      </div>
    </AppShell>
  );
}
