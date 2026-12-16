import { describe, expect, it } from "vitest";
import { todayCentral } from "./rules";
import { exifCalendarDay, exifCaptureRaw, formatCaptureDay, libraryPhotoError, readCaptureDay } from "./photo-date";

function u16(value: number): Buffer {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
}

function u32(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
}

/** A tiny JPEG whose EXIF DateTimeOriginal is the given "YYYY:MM:DD HH:MM:SS". */
function jpegWithCapture(dateTime: string): Buffer {
  const text = Buffer.from(`${dateTime}\0`, "ascii");
  if (text.length !== 20) throw new Error("EXIF date must be 19 characters.");
  const exifIfdOffset = 26;
  const stringOffset = 44;
  const tiff = Buffer.concat([
    Buffer.from("II"),
    u16(42),
    u32(8),
    u16(1),
    u16(0x8769),
    u16(4),
    u32(1),
    u32(exifIfdOffset),
    u32(0),
    u16(1),
    u16(0x9003),
    u16(2),
    u32(text.length),
    u32(stringOffset),
    u32(0),
    text,
  ]);
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "ascii"), tiff]);
  const marker = Buffer.alloc(4);
  marker[0] = 0xff;
  marker[1] = 0xe1;
  marker.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), marker, payload, Buffer.from([0xff, 0xd9])]);
}

describe("capture day", () => {
  it("prefers the EXIF capture day over the file date", async () => {
    const bytes = jpegWithCapture("2026:12:10 08:30:00");
    const file = new File([Uint8Array.from(bytes)], "gym.jpg", {
      type: "image/jpeg",
      lastModified: Date.parse("2026-12-16T18:00:00Z"),
    });
    expect(await exifCaptureRaw(file)).toBe("2026:12:10 08:30:00");
    expect(await readCaptureDay(file)).toBe("2026-12-10");
  });

  it("falls back to the file date in US Central", async () => {
    const taken = Date.parse("2026-12-11T04:30:00Z");
    const file = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], "plain.jpg", {
      type: "image/jpeg",
      // 04:30 UTC is still the previous evening in Chicago.
      lastModified: taken,
    });
    expect(todayCentral(new Date(taken))).toBe("2026-12-10");
    expect(await readCaptureDay(file)).toBe("2026-12-10");
  });

  it("has no day when the file date is missing and EXIF is absent", async () => {
    const file = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], "plain.jpg", {
      type: "image/jpeg",
      lastModified: 0,
    });
    expect(await readCaptureDay(file)).toBeNull();
  });
});

describe("EXIF calendar day", () => {
  it("reads a camera date or an ISO date", () => {
    expect(exifCalendarDay("2026:12:16 08:30:00")).toBe("2026-12-16");
    expect(exifCalendarDay("2026-12-16")).toBe("2026-12-16");
  });

  it("rejects a date that is not a real day", () => {
    expect(exifCalendarDay("2026:02:31 00:00:00")).toBeNull();
    expect(exifCalendarDay("not a date")).toBeNull();
    expect(exifCalendarDay(null)).toBeNull();
  });
});

describe("library photo must be from today", () => {
  const today = "2026-12-16";

  it("accepts a photo taken today", () => {
    expect(libraryPhotoError("2026-12-16", today)).toBeNull();
    expect(libraryPhotoError("2026:12:16 21:04:00", today)).toBeNull();
  });

  it("names the day when the photo is from another day", () => {
    expect(libraryPhotoError("2026-12-10", today)).toBe(
      `That photo is from ${formatCaptureDay("2026-12-10")}. Choose a photo taken today.`,
    );
    expect(formatCaptureDay("2026-12-10")).toBe("Thu, Dec 10, 2026");
  });

  it("asks for a photo from today when the date is missing", () => {
    expect(libraryPhotoError(null, today)).toBe("That photo has no date. Choose a photo taken today.");
    expect(libraryPhotoError("nope", today)).toBe("That photo has no date. Choose a photo taken today.");
  });
});
