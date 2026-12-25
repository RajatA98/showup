// Runs against a local Supabase only. See "npm run test:db".
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { ingest } from "../lib/ingest";
import { boardFilter } from "../lib/board";
import { hashToken, makeToken } from "../lib/tracked";

const url = process.env.TEST_SUPABASE_URL ?? "";
const anonKey = process.env.TEST_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.TEST_SUPABASE_SERVICE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("These tests only run against a local database.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceKey, options);

async function member(name: string): Promise<{ id: string; client: SupabaseClient }> {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { display_name: name },
  });
  if (error || !data.user) throw error ?? new Error("no user");
  const client = createClient(url, anonKey, options);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

async function group(...ids: string[]): Promise<string> {
  const { data, error } = await admin.from("groups")
    .insert({ name: "Test", invite_code: randomUUID().slice(0, 8) }).select("id").single();
  if (error) throw error;
  await admin.from("memberships").insert(ids.map((user_id) => ({ group_id: data.id, user_id })));
  return data.id;
}

async function count(client: SupabaseClient, table: string, column: string, value: string): Promise<number> {
  const { data } = await client.from(table).select("*").eq(column, value);
  return data?.length ?? 0;
}

describe("private groups", () => {
  let a: Awaited<ReturnType<typeof member>>, b: typeof a, outsider: typeof a, groupId: string;
  beforeAll(async () => {
    [a, b, outsider] = await Promise.all([member("A"), member("B"), member("Out")]);
    groupId = await group(a.id, b.id);
  });

  it("a member sees the group, its members and their profiles", async () => {
    expect(await count(a.client, "groups", "id", groupId)).toBe(1);
    expect(await count(a.client, "memberships", "group_id", groupId)).toBe(2);
    expect(await count(a.client, "profiles", "id", b.id)).toBe(1);
  });

  it("someone outside sees no group, no members and no profile", async () => {
    expect(await count(outsider.client, "groups", "id", groupId)).toBe(0);
    expect(await count(outsider.client, "memberships", "group_id", groupId)).toBe(0);
    expect(await count(outsider.client, "profiles", "id", b.id)).toBe(0);
  });

  it("everyone can read their own profile", async () => {
    expect(await count(outsider.client, "profiles", "id", outsider.id)).toBe(1);
  });

  it("nobody can add themselves to a group", async () => {
    const { error } = await outsider.client.from("memberships").insert({ group_id: groupId, user_id: outsider.id });
    expect(error).not.toBeNull();
  });

  it("a groupmate reads check-ins and an outsider does not", async () => {
    await admin.from("checkins").insert({ user_id: b.id, day: "2026-12-01", type: "rest" });
    expect(await count(a.client, "checkins", "user_id", b.id)).toBe(1);
    expect(await count(outsider.client, "checkins", "user_id", b.id)).toBe(0);
  });

  it("the board loads today plus every open excuse this week, and nothing older", async () => {
    const day = (n: number) => `2026-11-${String(n).padStart(2, "0")}`; // Monday is the 9th, today the 13th
    const excuse = { user_id: b.id, type: "excuse", excuse_reason: "sick", excuse_note: "x" };
    const { error } = await admin.from("checkins").insert([
      { ...excuse, day: day(8), excuse_status: "pending" },
      { ...excuse, day: day(9), excuse_status: "pending" },
      { ...excuse, day: day(10), excuse_status: "approved" },
      { user_id: b.id, day: day(11), type: "gym" },
      { user_id: b.id, day: day(13), type: "gym" },
    ].map((row) => ({ excuse_reason: null, excuse_note: null, excuse_status: null, ...row })));
    expect(error).toBeNull();
    const { data } = await a.client.from("checkins").select("day").eq("user_id", b.id).or(boardFilter(day(13), day(9))).order("day");
    expect(data?.map((row) => row.day)).toEqual([day(9), day(13)]);
  });

  it("the Wall of Shame needs an account", async () => {
    const { data } = await admin.from("wall_cards").insert({
      user_id: b.id, display_name: "B", day: "2026-12-01", streak_lost: 1,
      excuse: "None", evidence: "None", ruling: "No-show", report_text: "x",
    }).select("id").single();
    const visitor = createClient(url, anonKey, options);
    expect(await count(visitor, "wall_cards", "id", data!.id)).toBe(0);
    expect(await count(outsider.client, "wall_cards", "id", data!.id)).toBe(1);
  });
});

describe("watch workouts", () => {
  const now = new Date("2026-12-24T18:00:00Z"); // Thursday noon in Chicago
  const run = {
    source: "apple-health", activity_type: "Running",
    started_at: "2026-12-24T07:00:00-06:00", ended_at: "2026-12-24T07:40:00-06:00",
  };
  async function connected() {
    const user = await member("Runner");
    const token = makeToken();
    const { error } = await admin.from("watch_connections").insert({ user_id: user.id, token_hash: hashToken(token) });
    if (error) throw error;
    return { ...user, token };
  }
  const streakOf = async (id: string) =>
    (await admin.from("profiles").select("streak").eq("id", id).single()).data?.streak;

  it("posts a check-in to the member's day without making it public", async () => {
    const user = await connected();
    const result = await ingest(admin, user.token, run, now);
    expect(result).toEqual({ status: 200, body: { ok: true, results: ["checked_in"] } });
    const { data } = await admin.from("checkins").select("day, type, source, caption, is_public, backfilled, photo_path").eq("user_id", user.id);
    expect(data).toEqual([{
      day: "2026-12-24", type: "gym", source: "apple-health", caption: "Running, 40 min",
      is_public: false, backfilled: false, photo_path: null,
    }]);
    expect(await streakOf(user.id)).toBe(1);
  });

  it("the same workout sent five times at once counts once", async () => {
    const user = await connected();
    const all = await Promise.all(Array.from({ length: 5 }, () => ingest(admin, user.token, run, now)));
    const results = all.flatMap((r) => ("results" in r.body ? r.body.results : ["error"])).sort();
    expect(results).toEqual(["checked_in", "duplicate", "duplicate", "duplicate", "duplicate"]);
    expect(await streakOf(user.id)).toBe(1);
  });

  it("a second workout that day does not add to the streak", async () => {
    const user = await connected();
    const second = { ...run, started_at: "2026-12-24T09:00:00-06:00", ended_at: "2026-12-24T09:30:00-06:00" };
    const result = await ingest(admin, user.token, { workouts: [run, second] }, now);
    expect(result.body).toEqual({ ok: true, results: ["checked_in", "already_posted"] });
    expect(await streakOf(user.id)).toBe(1);
  });

  it("fills an earlier day this week and skips short or old workouts", async () => {
    const user = await connected();
    const on = (day: string, minutes: string) => ({ ...run, started_at: `${day}T07:00:00-06:00`, ended_at: `${day}T07:${minutes}:00-06:00` });
    const result = await ingest(admin, user.token, { workouts: [on("2026-12-22", "40"), on("2026-12-23", "05"), on("2026-12-18", "40")] }, now);
    expect(result.body).toEqual({ ok: true, results: ["checked_in", "too_short", "day_closed"] });
    const { data } = await admin.from("checkins").select("day, backfilled").eq("user_id", user.id);
    expect(data).toEqual([{ day: "2026-12-22", backfilled: true }]);
  });

  it("refuses a wrong token, and a token after disconnecting", async () => {
    const user = await connected();
    expect((await ingest(admin, makeToken(), run, now)).status).toBe(401);
    expect((await ingest(admin, null, run, now)).status).toBe(401);
    await admin.from("watch_connections").delete().eq("user_id", user.id);
    expect((await ingest(admin, user.token, run, now)).status).toBe(401);
  });

  it("refuses a malformed workout", async () => {
    const user = await connected();
    expect((await ingest(admin, user.token, { ...run, started_at: "yesterday" }, now)).status).toBe(400);
  });

  it("members cannot read connections or call the save function", async () => {
    const user = await connected();
    expect(await count(user.client, "watch_connections", "user_id", user.id)).toBe(0);
    const { error } = await user.client.rpc("record_tracked_workout", {
      p_user_id: user.id, p_source: "garmin", p_activity_type: "Run", p_started_at: run.started_at,
      p_ended_at: run.ended_at, p_day: "2026-12-24", p_backfilled: false, p_caption: "x",
    });
    expect(error).not.toBeNull();
  });
});
