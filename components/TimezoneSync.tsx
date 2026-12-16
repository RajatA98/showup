"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { rememberTimezone } from "@/app/checkin/actions";

/** Stores the device timezone so Monday 8:00am is that member's morning. */
export default function TimezoneSync({ stored }: { stored: string | null }) {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!detected || detected === stored) return;
    started.current = true;
    void rememberTimezone(detected).then(() => router.refresh());
  }, [stored, router]);

  return null;
}
