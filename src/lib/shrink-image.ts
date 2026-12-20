/**
 * Makes a photo smaller in the browser before it's uploaded: at most `max` pixels on its longest
 * side, as a JPEG. Phone photos are often 3 to 8MB each; ten of them are too big to send in one
 * go (our server only accepts a few MB per request), and slow on mobile data. A 1600px JPEG is
 * about 200 to 500KB and still sharp on any screen.
 *
 * Keeps the original if the browser can't read it (e.g. some HEIC photos) or if it's already smaller.
 */
export async function shrinkImage(file: File, max = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return keep(file);
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return keep(file);
    }
    // White behind see-through PNGs (JPEG has no transparency).
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return keep(file);
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return keep(file);
  }
}

/**
 * A copy of the file held in the phone's memory. A photo picked from the gallery, WhatsApp or Google Photos is only a
 * pointer to a file on the phone; if that file is moved, synced or changed before the form is sent (a few minutes later),
 * Android Chrome refuses to send it and the upload fails with no answer at all. Throws if the file can't be read.
 */
export async function inMemory(file: File): Promise<File> {
  return new File([await file.arrayBuffer()], file.name, { type: file.type, lastModified: file.lastModified });
}

/** inMemory, but if the file can't be read right now, keep the original (the form checks again when sending). */
async function keep(file: File): Promise<File> {
  try {
    return await inMemory(file);
  } catch {
    return file;
  }
}

/** Total size of files, in MB. */
export const totalMb = (files: (File | Blob | null | undefined)[]) => files.reduce((n, f) => n + (f?.size ?? 0), 0) / (1024 * 1024);
