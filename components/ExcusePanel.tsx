"use client";

import { useEffect, useState } from "react";

interface ExcusePanelProps {
  name: string;
  reason: "sick" | "injured";
  note: string;
  photoUrl?: string;
  canRule: boolean;
  onApprove?: () => void;
  onCallBs?: () => void;
  busy?: boolean;
}

const REASON_TEXT = { sick: "Sick", injured: "Injured" } as const;

export default function ExcusePanel({
  name,
  reason,
  note,
  photoUrl,
  canRule,
  onApprove,
  onCallBs,
  busy,
}: ExcusePanelProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="border-2 border-line p-4">
      <div className="flex gap-4">
        {photoUrl ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 border-2 border-line"
            aria-label={`Open ${name}'s photo full size`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt={`${name}'s evidence`} className="block h-20 w-20 object-cover" />
          </button>
        ) : null}
        <dl className="min-w-0 flex-1 space-y-1">
          <div className="statline">
            <dt>Reason</dt>
            <span className="leader" aria-hidden="true" />
            <dd className="font-display text-lg font-black">{REASON_TEXT[reason]}</dd>
          </div>
          <div>
            <dt className="sr-only">Note</dt>
            <dd className="break-words">{note}</dd>
          </div>
        </dl>
      </div>

      {canRule ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onApprove}
            disabled={busy}
            className="font-display min-h-[52px] border-2 border-paper px-4 text-xl font-black text-paper disabled:opacity-50"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={onCallBs}
            disabled={busy}
            className="font-display min-h-[52px] bg-gold px-4 text-xl font-black text-ink disabled:opacity-50"
          >
            Call BS
          </button>
        </div>
      ) : (
        <p className="mt-4 text-mute">Pending. Your group will decide.</p>
      )}

      {open && photoUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name}'s photo`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/95 p-5"
          onClick={() => setOpen(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt={`${name}'s evidence, full size`} className="max-h-[80vh] max-w-full" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="font-display mt-4 min-h-[52px] border-2 border-paper px-6 text-xl font-black"
          >
            Close
          </button>
        </div>
      ) : null}
    </div>
  );
}
