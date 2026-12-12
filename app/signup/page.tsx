import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { safeNextPath } from "@/lib/auth-redirect";
import { getUser } from "@/lib/supabase/server";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [params, user] = await Promise.all([searchParams, getUser()]);
  const next = Array.isArray(params.next) ? params.next[0] : params.next;
  if (user) redirect(safeNextPath(next));

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-5 py-12">
      <section className="w-full max-w-[26rem]">
        <p className="text-[1.0625rem] font-semibold tracking-tight">Showup</p>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign up.</h1>
        <p className="mt-2 text-mute">No verification. You are in at once.</p>
        <AuthForm mode="signup" next={next} />
      </section>
    </main>
  );
}
