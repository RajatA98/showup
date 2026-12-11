"use client";

import { useEffect, useRef, useState } from "react";
import { checkIn, type CheckInResult } from "@/app/checkin/actions";
import { createClient } from "@/lib/supabase/client";
import { resizeToJpeg } from "@/lib/photo";

type Kind = "gym" | "rest" | "excuse";

export default function CheckinForm({ userId, restDaysLeft }: { userId: string; restDaysLeft: number }) {
  const [kind, setKind] = useState<Kind>("gym");
  const [photo, setPhoto] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [reason, setReason] = useState<"sick" | "injured">("sick");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const restBlocked = kind === "rest" && restDaysLeft === 0;
  const requiredMissing = ((kind === "gym" || kind === "excuse") && !photo) ||
    (kind === "excuse" && (!note.trim() || !reason));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || requiredMissing || restBlocked) return;
    setPending(true);
    setMessage("");
    try {
      let photoPath: string | undefined;
      if (photo && (kind === "gym" || kind === "excuse")) {
        let blob: Blob;
        try {
          blob = await resizeToJpeg(photo);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "That photo could not be read. Try another.");
          return;
        }
        photoPath = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await createClient().storage.from("checkins").upload(photoPath, blob, {
          contentType: "image/jpeg",
        });
        if (error) {
          setMessage("The photo did not send. Try again.");
          return;
        }
      }
      const result: CheckInResult = await checkIn({
        type: kind,
        photoPath,
        caption: kind === "gym" ? caption : undefined,
        reason: kind === "excuse" ? reason : undefined,
        note: kind === "excuse" ? note : undefined,
      });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      window.location.reload();
    } catch {
      setMessage("That did not work. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-6">
      <fieldset>
        <legend className="mb-3">Check-in type</legend>
        <div className="grid grid-cols-3 gap-3">
          {(["gym", "rest", "excuse"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={kind === option}
              onClick={() => { setKind(option); setMessage(""); }}
              className={`aspect-square border-2 font-display text-2xl font-black uppercase ${kind === option ? "border-gold bg-gold text-ink" : "border-white bg-black text-white"}`}>
              {option === "gym" ? "Gym" : option === "rest" ? "Rest" : "Excuse"}
            </button>
          ))}
        </div>
      </fieldset>

      {kind === "rest" ? (
        restBlocked && <p className="text-shame">No rest days left this week.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <input ref={fileInput} className="sr-only" type="file" accept="image/*" capture="environment"
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} />
            {preview ? (
              <div className="flex items-center gap-4">
                {/* The selected photo is shown as a small preview. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Selected check-in photo" className="h-24 w-24 object-cover" />
                <button type="button" onClick={() => fileInput.current?.click()} className="min-h-[52px] border-2 border-white px-5 font-display text-xl font-black">Retake</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInput.current?.click()}
                className="flex aspect-square w-full max-w-56 items-center justify-center border-2 border-white font-display text-2xl font-black">Take photo</button>
            )}
          </div>
          {kind === "gym" ? (
            <label className="flex flex-col gap-2">Caption (optional)
              <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={140} rows={3}
                className="border-2 border-white bg-black p-3 text-white outline-none focus-visible:outline-gold" />
            </label>
          ) : (
            <>
              <label className="flex flex-col gap-2">Reason
                <select value={reason} onChange={(event) => setReason(event.target.value as "sick" | "injured")}
                  className="min-h-[52px] border-2 border-white bg-black px-3 text-white">
                  <option value="sick">Sick</option><option value="injured">Injured</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">Note
                <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={80} required placeholder="Thermometer, 101.2" rows={3}
                  className="border-2 border-white bg-black p-3 text-white placeholder:text-mute outline-none focus-visible:outline-gold" />
              </label>
            </>
          )}
          {photo && <p>Everyone on Showup can see this photo.</p>}
        </div>
      )}
      {message && <p role="alert" className="text-shame">{message}</p>}
      <button type="submit" disabled={pending || requiredMissing || restBlocked}
        className="min-h-[52px] w-full bg-gold px-6 font-display text-2xl font-black text-ink disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Posting" : "Post check-in"}
      </button>
    </form>
  );
}
