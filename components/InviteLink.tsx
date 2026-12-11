"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CheckIcon, LinkIcon } from "@phosphor-icons/react";

const noopSubscribe = () => () => {};

/** The group's invite link in a read-only field, with a copy button. */
export default function InviteLink({
  path,
  origin,
  solo,
}: {
  /** For example "/join/ABCD2345". */
  path: string;
  /** Built on the server from the request host. Empty falls back to the browser's origin. */
  origin: string;
  /** True when the group has only one member. */
  solo: boolean;
}) {
  const browserOrigin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
  const base = origin || browserOrigin;
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const url = `${base}${path}`;

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard blocked: select the text so it can be copied by hand.
      inputRef.current?.select();
    }
  };

  return (
    <section className="card p-4" aria-label="Invite">
      {solo ? <p className="mb-3 text-[0.9375rem] font-medium">Invite a friend to start.</p> : null}
      <label htmlFor="invite-link" className="field-label">
        Invite link
      </label>
      <input
        ref={inputRef}
        id="invite-link"
        type="text"
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="field"
      />
      <button type="button" onClick={onCopy} className="btn btn-secondary btn-block mt-3" aria-live="polite">
        {copied ? <CheckIcon size={18} aria-hidden="true" /> : <LinkIcon size={18} aria-hidden="true" />}
        {copied ? "Copied" : "Copy invite link"}
      </button>
    </section>
  );
}
