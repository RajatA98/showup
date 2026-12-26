"use client";

import { useEffect, useState } from "react";
import { XIcon } from "@phosphor-icons/react";

interface ExcusePanelProps {
  name: string;
  /** The day it covers, when that is not today. */
  day?: string;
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
  day,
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
    <div className="rounded-[12px] bg-raised p-3">
      <div className="flex gap-3">
        {photoUrl ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 overflow-hidden rounded-[12px]"
            aria-label={`Open ${name}'s photo full size`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt={`${name}'s evidence`} className="block h-20 w-20 bg-surface object-cover" />
          </button>
        ) : null}
        <dl className="min-w-0 flex-1">
          <dt className="sr-only">Reason</dt>
          <dd>
            <span className="chip">{REASON_TEXT[reason]}</span>
            {day ? <span className="ml-2 text-sm text-mute">For {day}</span> : null}
          </dd>
          <dt className="sr-only">Note</dt>
          <dd className="mt-2 break-words text-[0.9375rem] leading-snug">{note}</dd>
        </dl>
      </div>

      {canRule ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onApprove} disabled={busy} className="btn btn-secondary">
            Approve
          </button>
          <button type="button" onClick={onCallBs} disabled={busy} className="btn btn-primary">
            Call BS
          </button>
        </div>
      ) : (
        <p className="mt-3 text-[0.9375rem] text-mute">Pending. Your group will decide.</p>
      )}

      {open && photoUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name}'s photo`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5 backdrop-blur"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-raised text-fg"
          >
            <XIcon size={20} aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={`${name}'s evidence, full size`}
            className="max-h-[80vh] max-w-full rounded-[12px]"
          />
        </div>
      ) : null}
    </div>
  );
}
