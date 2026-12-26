import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

/**
 * Opens a live channel as the signed-in member. A channel that joins before the
 * session is attached joins as an anonymous visitor, and row security then sends
 * it nothing. Returns the cleanup for an effect.
 */
export function subscribeAsMember(channel: RealtimeChannel, supabase: SupabaseClient): () => void {
  let stopped = false;
  void supabase.realtime
    .setAuth()
    .catch(() => {})
    .then(() => {
      if (!stopped) channel.subscribe();
    });
  return () => {
    stopped = true;
    void supabase.removeChannel(channel);
  };
}
