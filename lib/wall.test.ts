import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isVisibleMemberCard } from "./wall";

describe("visible wall cards", () => {
  it("drops demo rows that have no user", () => {
    expect(isVisibleMemberCard({ user_id: null })).toBe(false);
    expect(isVisibleMemberCard({ user_id: undefined })).toBe(false);
  });

  it("keeps a member card that is still visible", () => {
    expect(isVisibleMemberCard({ user_id: "user-1", hidden: false })).toBe(true);
    expect(isVisibleMemberCard({ user_id: "user-1" })).toBe(true);
  });

  it("drops a hidden member card", () => {
    expect(isVisibleMemberCard({ user_id: "user-1", hidden: true })).toBe(false);
  });
});

describe("seeded wall cleanup migration", () => {
  it("deletes the four demo cards that have no user", () => {
    const name = readdirSync("supabase/migrations").find((file) =>
      file.endsWith("_delete_seeded_wall_cards.sql"),
    );
    expect(name).toBeTruthy();
    const sql = readFileSync(`supabase/migrations/${name}`, "utf8").toLowerCase();
    expect(sql).toContain("delete from public.wall_cards");
    expect(sql).toContain("user_id is null");
    for (const displayName of ["marcus", "priya", "tess", "jordan"]) {
      expect(sql).toContain(`'${displayName}'`);
    }
  });
});
