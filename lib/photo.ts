"use client";

async function decodeWithImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("That photo could not be read. Try another."));
      };
      image.src = url;
    });
  }
}

export async function resizeToJpeg(
  file: File,
  maxDim = 1024,
  quality = 0.8,
): Promise<Blob> {
  let image: ImageBitmap | HTMLImageElement;
  try {
    image = await decodeWithImage(file);
  } catch {
    throw new Error("That photo could not be read. Try another.");
  }
  const width = image.width;
  const height = image.height;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("That photo could not be read. Try another.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if ("close" in image && typeof image.close === "function") image.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("That photo could not be read. Try another."));
    }, "image/jpeg", quality);
  });
}
