const BLOCKED_EXACT = new Set(["/login", "/signup", "/demo"]);

/**
 * A relative path that is safe to send someone after sign-in or sign-up.
 * Auth screens and the removed demo are dropped so those destinations cannot loop.
 * `/` is the signed-in home, which is Friends.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/checkin"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("://") || value.includes("\\")) {
    return fallback;
  }
  const path = value.split(/[?#]/, 1)[0];
  if (path === "/") return "/friends";
  if (BLOCKED_EXACT.has(path) || path.startsWith("/demo/")) return fallback;
  return value;
}
