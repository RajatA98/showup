// Runs against a local Supabase only. See "npm run test:db".
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const url = process.env.TEST_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("These tests only run against a local database.");
process.env.NEXT_PUBLIC_SUPABASE_URL = url;
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.TEST_SUPABASE_SERVICE_KEY;
process.env.ANTHROPIC_API_KEY = "";
const { closeWeeks } = await import("../lib/close-week");
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

// A far-off week, so other tests' members and check-ins never overlap with it.
const SUNDAY = "2031-06-08";
const WEEK = ["2031-06-02", "2031-06-03", "2031-06-04", "2031-06-05", "2031-06-06", "2031-06-07"];
const AFTER_CLOSE = new Date("2031-06-09T14:00:00Z");

async function memberWithExcuse(status: "pending" | "rejected"): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({ email: `${randomUUID()}@example.test`, password: randomUUID(), email_confirm: true });
  if (error || !data.user) throw error ?? new Error("no user");
  const user_id = data.user.id;
  const saved = await admin.from("checkins").insert([
    ...WEEK.map((day) => ({ user_id, day, type: "gym" })),
    { user_id, day: SUNDAY, type: "excuse", excuse_reason: "sick", excuse_note: "PRIVATE NOTE", excuse_status: status },
  ]);
  if (saved.error) throw saved.error;
  return user_id;
}

it("closes a week once: rejected makes a card without the note, unruled counts as approved", async () => {
  const [rejected, unruled] = [await memberWithExcuse("rejected"), await memberWithExcuse("pending")];
  await admin.from("profiles").update({ streak: 7 }).in("id", [rejected, unruled]);
  await closeWeeks(AFTER_CLOSE);
  await closeWeeks(AFTER_CLOSE);

  const { data: profiles } = await admin.from("profiles").select("id, streak, on_wall").in("id", [rejected, unruled]);
  expect(profiles!.find((row) => row.id === rejected)).toMatchObject({ streak: 0, on_wall: true });
  expect(profiles!.find((row) => row.id === unruled)).toMatchObject({ streak: 7, on_wall: false });

  const { data: cards } = await admin.from("wall_cards").select("*").in("user_id", [rejected, unruled]);
  expect(cards).toHaveLength(1);
  expect(cards![0]).toMatchObject({ user_id: rejected, excuse: "Excuse rejected", ruling: "Rejected" });
  expect(JSON.stringify(cards![0])).not.toMatch(/PRIVATE NOTE|sick/i);

  const { data: closings } = await admin.from("week_closings").select("user_id, missed").eq("week_start", WEEK[0]).in("user_id", [rejected, unruled]);
  expect(closings).toHaveLength(2);
  expect(closings!.find((row) => row.user_id === unruled)?.missed).toBe(false);
});
