"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_PHOTO_MB } from "./types";
import { offerTopUp } from "@/lib/ai-top-up";

/** What the API suggests from the photo. The seller checks it and adds the price. */
export type AdDraft = {
  rootCategory: string;
  category: string;
  title: string;
  description: string;
  condition: string | null;
  specs: Record<string, string>;
};

/** Shrinks a photo in the browser before upload, so it's quick even on mobile data. */
export async function shrink(file: File, max = 1280): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file; // older browsers: send as it is
  }
}

/**
 * "Snap a photo and we'll fill in the details": the first thing on the sell form.
 * The photos chosen here become the ad's photos too.
 */
export function PhotoFill({ onFilled }: { onFilled: (files: File[], draft: AdDraft) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function run(list: FileList | null) {
    const files = Array.from(list ?? [])
      .filter((f) => f.type.startsWith("image/") && f.size <= MAX_PHOTO_MB * 1024 * 1024)
      .slice(0, 3);
    if (inputRef.current) inputRef.current.value = "";
    if (!files.length) {
      setError(`Choose a photo of your item (up to ${MAX_PHOTO_MB}MB).`);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      for (const f of files) data.append("photos[]", await shrink(f), "photo.jpg");
      const res = await fetch("/api/listings/suggest", { method: "POST", body: data, headers: { Accept: "application/json" } });

      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/sell")}`);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { data?: AdDraft; message?: string; errors?: Record<string, string[]> };
      if (!res.ok) offerTopUp(body);
      if (!res.ok || !body.data) {
        setError(body.errors ? Object.values(body.errors)[0]?.[0] ?? "" : body.message ?? "We couldn't read that photo. Please fill in the details yourself.");
        return;
      }
      onFilled(files, body.data);
    } catch {
      setError("We couldn't reach the server. Check your connection, or fill in the details yourself.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-8 rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
            <circle cx="12" cy="12.5" r="3.5" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">Fill in from a photo</p>
          <p className="mt-0.5 text-sm text-muted">Take a clear photo of your item and we&apos;ll suggest the category, title and details. You check them and set the price.</p>
        </div>
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void run(e.target.files)} />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-ink px-5 text-[15px] font-semibold text-white transition-colors hover:bg-ink-3 disabled:opacity-70"
      >
        {busy ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            Looking at your photo…
          </>
        ) : (
          "Choose or take a photo"
        )}
      </button>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : (
        <p className="mt-3 text-center text-xs text-subtle">Or pick a category below and fill it in yourself.</p>
      )}
    </div>
  );
}
