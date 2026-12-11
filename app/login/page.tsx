import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (await getUser()) redirect("/checkin");
  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;

  return (
    <main className="mx-auto flex w-full max-w-[64rem] flex-1 items-center px-6 py-16">
      <section className="w-full max-w-md">
        <h1 className="font-display text-6xl font-black leading-none">Sign in.</h1>
        <AuthForm mode="login" next={next} />
      </section>
    </main>
  );
}
