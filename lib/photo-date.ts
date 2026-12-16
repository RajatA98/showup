import { todayCentral } from "./rules";

const CAPTURE_TAGS = ["DateTimeOriginal", "CreateDate"] as const;

/**
 * A library photo counts only when it was taken today.
 * Today is US Central, the same day the check-in is stored under.
 * The capture day is EXIF DateTimeOriginal, then CreateDate, as the camera
 * wrote it (not shifted into UTC). If neither tag is present, the file's
 * lastModified time is read in US Central. No usable date is a rejection.
 * Camera shots skip this: they are live. The uploaded JPEG is drawn to a
 * canvas and loses EXIF, so the day is read here, before resizing.
 * exifr reads JPEG and HEIC the same way. Turning the pixels into a JPEG
 * stays in resizeToJpeg, which decodes HEIC in iOS Safari.
 */
export async function exifCaptureRaw(file: Blob): Promise<string | null> {
  try {
    const exifr = (await import("exifr")).default;
    // ArrayBuffer, not the Blob. exifr reads Blobs with FileReader, which a
    // browser has and a test runner does not. The bytes are the same.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const tags = await exifr.parse(bytes, {
      pick: [...CAPTURE_TAGS],
      reviveValues: false,
      translateValues: false,
    });
    if (!tags || typeof tags !== "object") return null;
    const record = tags as Record<string, unknown>;
    for (const tag of CAPTURE_TAGS) {
      const value = record[tag];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return null;
  } catch {
    return null;
  }
}

/** The EXIF calendar day, from the start of "YYYY:MM:DD" or "YYYY-MM-DD". */
export function exifCalendarDay(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const match = raw.trim().match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})/);
  if (!match) return null;
  const day = `${match[1]}-${match[2]}-${match[3]}`;
  return isRealDay(day) ? day : null;
}

function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [year, month, date] = day.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, date));
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === date;
}

export function formatCaptureDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, date)));
}

/**
 * Calendar day a library photo was taken.
 * EXIF first. File lastModified, in US Central, is the fallback.
 * Some phones set lastModified to now when a photo is handed to the picker,
 * so a file with no EXIF date can look like today. That limit is accepted:
 * the date check cannot see pixels, only the metadata the file still has.
 */
export async function readCaptureDay(file: File): Promise<string | null> {
  const fromExif = exifCalendarDay(await exifCaptureRaw(file));
  if (fromExif) return fromExif;
  if (!Number.isFinite(file.lastModified) || file.lastModified <= 0) return null;
  return todayCentral(new Date(file.lastModified));
}

/** Null when the photo may be posted. Otherwise the message to show. */
export function libraryPhotoError(captureDay: string | null, today: string): string | null {
  const day = exifCalendarDay(captureDay);
  if (day === today) return null;
  if (!day) return "That photo has no date. Choose a photo taken today.";
  return `That photo is from ${formatCaptureDay(day)}. Choose a photo taken today.`;
}
