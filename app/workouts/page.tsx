import { redirect } from "next/navigation";
import AppShell from "@/components/ui/AppShell";
import WorkoutPost from "@/components/WorkoutPost";
import { SEEDED_WORKOUTS } from "@/lib/seed-workouts";
import { getPublicWorkouts } from "@/lib/workouts";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function WorkoutsPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/workouts");

  const publicPosts = await getPublicWorkouts();
  const posts = [...publicPosts, ...SEEDED_WORKOUTS];

  return (
    <AppShell active="workouts" signedIn title="Workouts">
      <div className="space-y-4">
        {posts.map((post, index) => <WorkoutPost key={post.id} post={post} priority={index === 0} />)}
      </div>
    </AppShell>
  );
}
