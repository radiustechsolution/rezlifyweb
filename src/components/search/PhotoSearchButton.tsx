"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { shrink } from "@/components/sell/PhotoFill";
import { useFeature } from "@/lib/features-client";
import { toQueryString } from "@/lib/search-params";
import { cn } from "@/lib/utils";

type Found = { label: string; category: string | null; q: string; brand: string | null; specs: Record<string, string> };

/**
 * Camera button in the search box: search with a photo. The AI says what the item is,
 * then the normal search page opens with the right category and filters.
 * Hidden when photo search isn't switched on.
 */
export function PhotoSearchButton({ className }: { className?: string }) {
  const enabled = useFeature("photoSearch");
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  if (!enabled) return null;

  async function run(file: File | undefined) {
    if (inputRef.current) inputRef.current.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.append("photo", await shrink(file), "photo.jpg");
      const res = await fetch("/api/search/photo", { method: "POST", body: data, headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => ({}))) as { data?: Found; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !body.data) {
        setError(body.errors ? Object.values(body.errors)[0]?.[0] ?? "" : body.message ?? "We couldn't search with that photo.");
        return;
      }
      const f = body.data;
      const qs = toQueryString({ q: f.q || undefined, category: f.category ?? undefined, brand: f.brand ?? undefined }, f.specs);
      const url = `/search${qs}${qs ? "&" : "?"}photo=${encodeURIComponent(f.label)}`;
      setBusy(false);
      router.push(url);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => void run(e.target.files?.[0])} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Search with a photo"
        title="Search with a photo"
        className={cn("inline-flex shrink-0 items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-sand hover:text-ink", className)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
      </button>

      {busy || error
        ? createPortal(
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/40 p-6" onClick={() => !busy && setError("")}>
              <div role="status" className="w-full max-w-xs rounded-[20px] bg-card p-6 text-center shadow-[var(--shadow-lift)]" onClick={(e) => e.stopPropagation()}>
                {busy ? (
                  <>
                    <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-[3px] border-ink border-r-transparent" aria-hidden />
                    <p className="mt-4 text-[15px] font-bold">Looking at your photo…</p>
                    <p className="mt-1 text-sm text-muted">Finding similar items on sale.</p>
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-bold">Photo search</p>
                    <p className="mt-1.5 text-sm text-muted">{error}</p>
                    <button type="button" onClick={() => setError("")} className="mt-5 h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white">
                      OK
                    </button>
                  </>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
