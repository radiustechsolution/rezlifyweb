/**
 * Makes a photo smaller in the browser before it's uploaded: at most `max` pixels on its longest
 * side, as a JPEG. Phone photos are often 3 to 8MB each; ten of them are too big to send in one
 * go (our server only accepts a few MB per request), and slow on mobile data. A 1600px JPEG is
 * about 200 to 500KB and still sharp on any screen.
 *
 * Keeps the original if the browser can't read it (e.g. some HEIC photos) or if it's already smaller.
 */
export async function shrinkImage(file: File, max = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    // White behind see-through PNGs (JPEG has no transparency).
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}

/** Total size of files, in MB. */
export const totalMb = (files: (File | Blob | null | undefined)[]) => files.reduce((n, f) => n + (f?.size ?? 0), 0) / (1024 * 1024);
