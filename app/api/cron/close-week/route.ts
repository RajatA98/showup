import { timingSafeEqual } from "node:crypto";
import { closeWeeks } from "@/lib/close-week";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const actual = Buffer.from(header);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length) return false;
  return timingSafeEqual(actual, wanted);
}

/** Once a day at 14:00 UTC (8:00am Chicago in winter). Hobby cron cannot run more often. Each member is closed on the first run after their own Monday 8:00am. */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    const result = await closeWeeks();
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
