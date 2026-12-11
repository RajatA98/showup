import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export const GROUP_NAME_MAX = 30;
export const INVITE_CODE_LENGTH = 8;

// No 0/O, 1/I/L: easy to read aloud and type.
const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const INVITE_PATTERN = new RegExp(`^[${INVITE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An 8-character invite code from the unambiguous alphabet, using a secure random source. */
export function makeInviteCode(): string {
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % INVITE_ALPHABET.length);
  let out = "";
  while (out.length < INVITE_CODE_LENGTH) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b < limit && out.length < INVITE_CODE_LENGTH) out += INVITE_ALPHABET[b % INVITE_ALPHABET.length];
    }
  }
  return out;
}

/** Upper-cases a code from a link. Returns null when it cannot be a valid code. */
export function normalizeInviteCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return INVITE_PATTERN.test(code) ? code : null;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function membersLabel(n: number): string {
  return n === 1 ? "1 member" : `${n} members`;
}

/** True when the user belongs to the group. */
export async function isMember(client: SupabaseClient, groupId: string, userId: string): Promise<boolean> {
  if (!isUuid(groupId)) return false;
  const { data, error } = await client
    .from("memberships")
    .select("group_id")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();
  return !error && Boolean(data);
}

/** The ids of every member of a group. */
export async function memberIdsOf(client: SupabaseClient, groupId: string): Promise<string[]> {
  const { data } = await client.from("memberships").select("user_id").eq("group_id", groupId);
  return (data ?? []).map((m: { user_id: string }) => m.user_id);
}

/** True when the two users share at least one group. */
export async function sharesGroup(client: SupabaseClient, a: string, b: string): Promise<boolean> {
  if (a === b) return false;
  const { data, error } = await client.from("memberships").select("group_id, user_id").in("user_id", [a, b]);
  if (error || !data) return false;
  const ofA = new Set<string>();
  const ofB = new Set<string>();
  for (const m of data as { group_id: string; user_id: string }[]) {
    (m.user_id === a ? ofA : ofB).add(m.group_id);
  }
  for (const g of ofA) if (ofB.has(g)) return true;
  return false;
}

/** The set of users who share at least one group with the viewer (the viewer excluded). */
export async function groupmatesOf(client: SupabaseClient, viewerId: string): Promise<Set<string>> {
  const { data: mine } = await client.from("memberships").select("group_id").eq("user_id", viewerId);
  const groupIds = (mine ?? []).map((m: { group_id: string }) => m.group_id);
  if (groupIds.length === 0) return new Set();
  const { data } = await client.from("memberships").select("user_id").in("group_id", groupIds);
  const out = new Set((data ?? []).map((m: { user_id: string }) => m.user_id));
  out.delete(viewerId);
  return out;
}
