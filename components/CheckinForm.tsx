"use client";

import { useEffect, useRef, useState } from "react";
import { BarbellIcon, CameraIcon, GlobeIcon, ImagesIcon, LockIcon, MoonIcon, ThermometerIcon, XIcon } from "@phosphor-icons/react";
import { checkIn, type CheckInResult } from "@/app/checkin/actions";
import { createClient } from "@/lib/supabase/client";
import { libraryPhotoError, readCaptureDay } from "@/lib/photo-date";
import { resizeToJpeg } from "@/lib/photo";
import { todayCentral } from "@/lib/rules";

type Kind = "gym" | "rest" | "excuse";
type Source = "camera" | "library";

export default function CheckinForm({ userId, restDaysLeft }: { userId: string; restDaysLeft: number }) {
  const [kind, setKind] = useState<Kind>("gym");
  const [photo, setPhoto] = useState<File | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [capturedOn, setCapturedOn] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [reason, setReason] = useState<"sick" | "injured">("sick");
  const [note, setNote] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const previewUrl = useRef("");

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function replacePreview(file: File | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    const url = file ? URL.createObjectURL(file) : "";
    previewUrl.current = url;
    setPreview(url);
    setPhoto(file);
  }

  function clearPhoto() {
    replacePreview(null);
    setSource(null);
    setCapturedOn(null);
  }

  function openPicker(input: HTMLInputElement | null) {
    if (!input || reading || pending) return;
    input.value = "";
    input.click();
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>, picked: Source) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    setMessage("");
    if (picked === "camera") {
      setCapturedOn(null);
      setSource("camera");
      replacePreview(file);
      return;
    }
    setReading(true);
    try {
      const captured = await readCaptureDay(file);
      const error = libraryPhotoError(captured, todayCentral());
      if (error) {
        clearPhoto();
        setMessage(error);
        return;
      }
      setCapturedOn(captured);
      setSource("library");
      replacePreview(file);
    } finally {
      setReading(false);
    }
  }

  const restBlocked = kind === "rest" && restDaysLeft === 0;
  const requiredMissing = ((kind === "gym" || kind === "excuse") && !photo) ||
    (kind === "excuse" && (!note.trim() || !reason));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || reading || requiredMissing || restBlocked) return;
    setPending(true);
    setMessage("");
    try {
      let photoPath: string | undefined;
      if (photo && (kind === "gym" || kind === "excuse")) {
        if (source === "library") {
          const error = libraryPhotoError(capturedOn, todayCentral());
          if (error) {
            setMessage(error);
            return;
          }
        }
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
        isPublic: kind === "gym" && isPublic,
        source: source ?? "camera",
        capturedOn: source === "library" ? capturedOn ?? undefined : undefined,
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

  const kinds: { value: Kind; label: string; Icon: typeof BarbellIcon }[] = [
    { value: "gym", label: "Gym", Icon: BarbellIcon },
    { value: "rest", label: "Rest", Icon: MoonIcon },
    { value: "excuse", label: "Excuse", Icon: ThermometerIcon },
  ];

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset>
        <legend className="field-label">Check-in type</legend>
        <div className="flex rounded-full bg-surface p-1">
          {kinds.map(({ value, label, Icon }) => {
            const blocked = value === "rest" && restDaysLeft === 0;
            return (
              <button key={value} type="button" disabled={blocked} aria-pressed={kind === value}
                onClick={() => { setKind(value); setMessage(""); }}
                className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${kind === value ? "bg-fg text-bg" : "text-mute"}`}>
                <Icon size={18} aria-hidden="true" />{label}
              </button>
            );
          })}
        </div>
        {restDaysLeft === 0 && <p className="mt-2 text-sm text-mute">No rest days left this week.</p>}
      </fieldset>

      {kind !== "rest" && <>
        {/* Two inputs on purpose. iOS keeps a capture mode if it is toggled on one element,
            and a Home Screen web app then opens the camera for the library button too. */}
        <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment"
          aria-label="Take photo" onChange={(event) => void onFile(event, "camera")} />
        <input ref={libraryInput} className="sr-only" type="file" accept="image/*"
          aria-label="Choose from library" onChange={(event) => void onFile(event, "library")} />
        <div>
          {preview ? (
            <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] border border-line-strong bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Selected check-in photo" className="h-full w-full object-cover" />
              <div className="absolute inset-x-3 top-3 flex flex-wrap justify-end gap-2">
                <button type="button" disabled={pending || reading} onClick={() => openPicker(cameraInput.current)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-bg/85 px-4 text-sm font-medium backdrop-blur-sm disabled:opacity-40">
                  <XIcon size={16} aria-hidden="true" /> Retake
                </button>
                <button type="button" disabled={pending || reading} onClick={() => openPicker(libraryInput.current)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-bg/85 px-4 text-sm font-medium backdrop-blur-sm disabled:opacity-40">
                  {source === "library" ? "Choose another" : "Library"}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => openPicker(cameraInput.current)} disabled={reading || pending}
                className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-line-strong bg-surface px-3 text-center text-mute disabled:opacity-40">
                <CameraIcon size={32} aria-hidden="true" />
                <span className="text-sm font-medium leading-tight">Take photo</span>
              </button>
              <button type="button" onClick={() => openPicker(libraryInput.current)} disabled={reading || pending} aria-busy={reading}
                className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-line-strong bg-surface px-3 text-center text-mute disabled:opacity-40">
                <ImagesIcon size={32} aria-hidden="true" />
                <span className="text-sm font-medium leading-tight">{reading ? "Reading photo" : "Choose from library"}</span>
              </button>
            </div>
          )}
        </div>

        {kind === "gym" ? <>
          <label>
            <span className="field-label">Caption <span className="text-dim">(optional)</span></span>
            <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={140} rows={3} className="field" />
          </label>
          <section className="card divide-y divide-line px-4">
            <div className="flex items-start gap-3 py-3">
              <LockIcon size={20} className="mt-0.5 shrink-0 text-mute" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Your groups</p>
                <p className="text-xs text-mute">Always. This is where the streak counts.</p>
              </div>
              <input type="checkbox" checked disabled aria-label="Share with your groups" className="mt-1 accent-ember" />
            </div>
            <label className="flex items-start gap-3 py-3">
              <GlobeIcon size={20} className="mt-0.5 shrink-0 text-mute" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Public</span>
                <span className="block text-xs text-mute">Also show this post in the Workouts feed.</span>
              </span>
              <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} aria-label="Show this post in Workouts" className="mt-1 accent-ember" />
            </label>
          </section>
        </> : <>
          <fieldset>
            <legend className="field-label">Reason</legend>
            <div className="flex gap-2">
              {(["sick", "injured"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={reason === value} onClick={() => setReason(value)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium ${reason === value ? "border-ember bg-ember-soft text-ember" : "border-line-strong text-mute"}`}>
                  {value === "sick" ? "Sick" : "Injured"}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            <span className="field-label">Note</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={80} required placeholder="Thermometer, 101.2" rows={3} className="field" />
          </label>
        </>}
        {photo && <p className="text-sm text-mute">{kind === "gym" && isPublic ? "Everyone on Showup can see this photo." : "Only your groups can see this photo."}</p>}
      </>}

      {message && <p role="alert" className="field-error">{message}</p>}
      <button type="submit" disabled={pending || reading || requiredMissing || restBlocked} className="btn btn-primary btn-block">
        {pending ? "Posting" : "Post check-in"}
      </button>
    </form>
  );
}
