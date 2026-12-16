"use client";

import { useActionState } from "react";
import { updateDisplayName, type DisplayNameState } from "@/app/settings/actions";
import { NAME_MAX } from "@/lib/rules";

function messageFor(error: NonNullable<DisplayNameState["error"]>): string {
  if (error === "empty") return "Enter a name.";
  if (error === "too-long") return `${NAME_MAX} characters max.`;
  return "That did not work. Try again.";
}

export default function DisplayNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<DisplayNameState, FormData>(updateDisplayName, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <label>
        <span className="field-label">Display name</span>
        <input
          className="field"
          name="displayName"
          type="text"
          required
          maxLength={NAME_MAX}
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="done"
          defaultValue={name}
          key={name}
        />
      </label>
      <p className="text-sm text-mute">Your group sees this. {NAME_MAX} characters.</p>
      {state.error ? (
        <p role="alert" className="text-sm text-shame">
          {messageFor(state.error)}
        </p>
      ) : state.saved ? (
        <p role="status" className="text-sm text-ok">
          Saved.
        </p>
      ) : null}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save name"}
      </button>
    </form>
  );
}
