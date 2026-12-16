import { NAME_MAX } from "./rules";

export type DisplayNameError = "empty" | "too-long";

export type DisplayNameParse =
  | { ok: true; name: string }
  | { ok: false; error: DisplayNameError };

/** A profile name the database will accept: trimmed, 1 to NAME_MAX characters. */
export function parseDisplayName(value: string): DisplayNameParse {
  const name = value.trim();
  if (!name) return { ok: false, error: "empty" };
  if (name.length > NAME_MAX) return { ok: false, error: "too-long" };
  return { ok: true, name };
}
