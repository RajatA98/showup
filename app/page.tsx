import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

/** Home screen entry: Friends when signed in, sign-in when not. */
export default async function Home() {
  const user = await getUser();
  redirect(user ? "/friends" : "/login");
}
