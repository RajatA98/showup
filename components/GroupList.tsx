"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createGroup, type CreateGroupState } from "@/app/friends/actions";
import Avatar from "@/components/ui/Avatar";

export interface GroupSummary {
  id: string;
  name: string;
  memberCount: number;
  /** Up to 4 member names, for the avatar stack. */
  memberNames: string[];
  needsRuling: boolean;
}

const NAME_MAX = 30;

function membersLabel(n: number): string {
  return n === 1 ? "1 member" : `${n} members`;
}

/** The member's groups, one row each, linking to the group page. */
export default function GroupList({ groups }: { groups: GroupSummary[] }) {
  return (
    <ul className="card divide-y divide-line">
      {groups.map((g) => (
        <li key={g.id}>
          <Link href={`/friends/${g.id}`} className="flex items-center gap-3 px-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9375rem] font-semibold">{g.name}</p>
              <p className="mt-0.5 text-xs text-dim">{membersLabel(g.memberCount)}</p>
              {g.needsRuling ? <span className="chip chip-ember mt-2">Needs a ruling</span> : null}
            </div>
            <span className="flex shrink-0 -space-x-2">
              {g.memberNames.slice(0, 4).map((name, i) => (
                <span key={`${name}-${i}`} className="rounded-full ring-2 ring-surface">
                  <Avatar name={name} size="sm" />
                </span>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One field and one button. On success the server redirects to the new group. */
export function CreateGroupForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const [state, formAction, pending] = useActionState<CreateGroupState, FormData>(createGroup, {});
  return (
    <form action={formAction} className="w-full text-left">
      <label htmlFor="group-name" className="field-label">
        Group name
      </label>
      <input
        id="group-name"
        name="name"
        type="text"
        className="field"
        maxLength={NAME_MAX}
        required
        autoComplete="off"
        autoFocus={autoFocus}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "group-name-error" : undefined}
      />
      {state.error ? (
        <p id="group-name-error" className="field-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-primary btn-block mt-4" disabled={pending}>
        {pending ? "Creating" : "Create group"}
      </button>
    </form>
  );
}
