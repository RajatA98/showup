import { redirect } from "next/navigation";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/supabase/server";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (await getUser()) redirect("/checkin");
  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-5 py-12">
      <section className="w-full max-w-[26rem]">
        <Link href="/" className="text-[1.0625rem] font-semibold tracking-tight">Showup</Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign up.</h1>
        <p className="mt-2 text-mute">No verification. You are in at once.</p>
        <AuthForm mode="signup" next={next} />
        <p className="mt-5 text-xs text-dim">Or look around first: <Link className="underline" href="/workouts">Workouts</Link> and <Link className="underline" href="/demo">the demo</Link></p>
      </section>
    </main>
  );
}
