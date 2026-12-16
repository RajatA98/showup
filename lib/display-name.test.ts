import { describe, expect, it } from "vitest";
import { NAME_MAX } from "./rules";
import { parseDisplayName } from "./display-name";

describe("parseDisplayName", () => {
  it("trims a usable name", () => {
    expect(parseDisplayName("  Ada  ")).toEqual({ ok: true, name: "Ada" });
  });

  it("accepts a name at the length limit", () => {
    const name = "a".repeat(NAME_MAX);
    expect(parseDisplayName(name)).toEqual({ ok: true, name });
  });

  it("rejects a blank name", () => {
    expect(parseDisplayName("")).toEqual({ ok: false, error: "empty" });
    expect(parseDisplayName("   ")).toEqual({ ok: false, error: "empty" });
  });

  it("rejects a name past the length limit", () => {
    expect(parseDisplayName("a".repeat(NAME_MAX + 1))).toEqual({ ok: false, error: "too-long" });
  });
});
