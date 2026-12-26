import { revalidatePath } from "next/cache";
import { ingest } from "@/lib/ingest";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_BYTES = 32_768;

/** A phone or watch posts finished workouts here, with the member's key as a bearer token. */
export async function POST(request: Request) {
  const token = /^Bearer (showup_[\w-]{43})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) {
    return Response.json({ ok: false, message: "Too large." }, { status: 413 });
  }
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return Response.json({ ok: false, message: "Too large." }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  try {
    const result = await ingest(createAdminClient(), token, body);
    if (result.status === 200 && result.body.ok && result.body.results.includes("checked_in")) {
      revalidatePath("/checkin");
      revalidatePath("/friends", "layout");
    }
    return Response.json(result.body, { status: result.status });
  } catch {
    return Response.json({ ok: false, message: "Could not save. Try again." }, { status: 500 });
  }
}
