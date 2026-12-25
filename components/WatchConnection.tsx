"use client";

import { useState, useTransition } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { connectWatch, disconnectWatch } from "@/app/settings/actions";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const id = `copy-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="flex gap-2">
        <input id={id} readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="field min-w-0" />
        <button
          type="button"
          className="btn btn-secondary shrink-0"
          aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              // Clipboard blocked: the field can be selected and copied by hand.
              document.getElementById(id)?.focus();
            }
          }}
        >
          {copied ? <CheckIcon size={18} aria-hidden="true" /> : <CopyIcon size={18} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

const BODY = [
  ["source", "apple-health"],
  ["activity_type", "The workout's name or type"],
  ["started_at", "Start Date, as ISO 8601 with time"],
  ["ended_at", "End Date, as ISO 8601 with time"],
] as const;

function SetupSteps() {
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm font-semibold underline underline-offset-4">How to set it up</summary>
      <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm text-mute">
        <li>
          Garmin only: in Garmin Connect, open Settings, then Connected Apps, and turn on Apple Health.
        </li>
        <li>In the Shortcuts app, make a new shortcut. Add Find Health Samples: workouts from the last 2 days.</li>
        <li>Add Repeat with Each. Inside it, add Get Contents of URL with the address above.</li>
        <li>
          Set it to POST. Add a header named Authorization with the value Bearer, a space, then your key.
        </li>
        <li>
          Set the request body to JSON with these text fields:
          <dl className="mt-2 space-y-1.5">
            {BODY.map(([name, value]) => (
              <div key={name}>
                <dt className="inline font-semibold text-fg">{name}</dt>{" "}
                <dd className="inline">{value}</dd>
              </div>
            ))}
          </dl>
        </li>
        <li>
          Under Automation, run the shortcut every evening. Apple Watch: add a second one that runs when a workout ends.
        </li>
        <li>Let both run without asking. Then run the shortcut once and allow it to read your workouts.</li>
      </ol>
      <p className="mt-3 text-sm text-mute">
        A workout needs 15 minutes, a walk needs 30. Any day this week counts. Sending one twice is fine.
      </p>
    </details>
  );
}

/** Connect, set up and disconnect the phone that sends workouts. The key is only ever shown once. */
export default function WatchConnection({ connected, received }: { connected: boolean; received: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const isConnected = connected || token !== null;

  const connect = () =>
    start(async () => {
      setError(null);
      setArmed(false);
      const result = await connectWatch().catch(() => ({ ok: false }) as const);
      if (!result.ok) {
        setError("Could not make a key. Try again.");
        return;
      }
      setAddress(`${window.location.origin}/api/ingest/workout`);
      setToken(result.token);
    });

  const disconnect = () =>
    start(async () => {
      setError(null);
      setArmed(false);
      const result = await disconnectWatch().catch(() => ({ ok: false }));
      if (result.ok) setToken(null);
      else setError("Could not disconnect. Try again.");
    });

  return (
    <div className="space-y-4">
      {isConnected ? (
        <p>
          <span className={`chip ${received && !token ? "chip-ok" : ""}`}>
            {received && !token ? "Connected" : "Waiting for the first workout"}
          </span>
        </p>
      ) : null}

      {token ? (
        <div className="space-y-3">
          <CopyRow label="Address" value={address} />
          <CopyRow label="Your key" value={token} />
          <p className="text-sm text-mute">
            Copy the key now. It is not shown again. Anyone who has it can check you in.
          </p>
        </div>
      ) : null}

      {isConnected ? <SetupSteps /> : null}

      {error ? (
        <p className="text-sm text-shame" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {!isConnected ? (
          <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={connect}>
            {pending ? "Connecting" : "Connect"}
          </button>
        ) : (
          <>
            {!token ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pending}
                onClick={() => (armed ? connect() : setArmed(true))}
              >
                {armed ? "Tap again. The old key stops working" : "Get a new key"}
              </button>
            ) : null}
            <button type="button" className="btn btn-danger btn-sm" disabled={pending} onClick={disconnect}>
              Disconnect
            </button>
          </>
        )}
      </div>
    </div>
  );
}
