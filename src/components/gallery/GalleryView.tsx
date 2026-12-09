"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { PublicGallery } from "@/lib/server/galleries";

const btn = "inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-semibold";

/** A heart: outlined, or filled when the picture is a favourite. */
function Heart({ on, className = "size-5" }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 6.1-8 11-8 11z" />
    </svg>
  );
}

function dayLabel(date: string | null) {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
}

/** A client gallery: every picture in a masonry grid, a full-screen viewer, hearts for favourites, and downloads when the photographer allows them. */
export function GalleryView({ gallery }: { gallery: PublicGallery }) {
  const { photos, token, download, allowFavourites } = gallery;
  const total = photos.length;
  const [picks, setPicks] = useState<Set<number>>(() => new Set(photos.filter((p) => p.favourite).map((p) => p.id)));
  /** While "Favourites" is on, the pictures that were hearted when it was switched on. A picture un-hearted meanwhile stays until it is switched off. */
  const [only, setOnly] = useState<Set<number> | null>(null);
  const [note, setNote] = useState("");
  const queue = useRef(new Map<number, Promise<void>>());
  const list = only ? photos.filter((p) => only.has(p.id)) : photos;
  const count = list.length;
  const [index, setIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const isOpen = index !== null;
  const current = index === null ? null : (list[index] ?? null);

  // Keys and page scroll while the viewer is open.
  useEffect(() => {
    if (!isOpen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setIndex(null);
      else if (e.key === "ArrowRight") setIndex((i) => (i === null ? i : (i + 1) % count));
      else if (e.key === "ArrowLeft") setIndex((i) => (i === null ? i : (i - 1 + count) % count));
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [isOpen, count]);

  function step(by: 1 | -1) {
    setIndex((i) => (i === null ? i : (i + by + count) % count));
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (start === null) return;
    const moved = e.changedTouches[0].clientX - start;
    if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
  }

  /** Opens the phone's share sheet, or copies the link where there is none. */
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: gallery.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      // They closed the share sheet, or the browser would not copy: nothing to do.
    }
  }

  /** The browser takes over the download from here; this just says it has begun, since a big bundle can take a moment to start. */
  function startBundle() {
    setStarting(true);
    window.setTimeout(() => setStarting(false), 6000);
  }

  /** Hearts a picture (or takes the heart back) at once, then tells the server. One picture's taps go in order, so quick taps cannot land the wrong way round. */
  function toggle(id: number) {
    const next = !picks.has(id);
    const set = (on: boolean) =>
      setPicks((prev) => {
        if (prev.has(id) === on) return prev;
        const out = new Set(prev);
        if (on) out.add(id);
        else out.delete(id);
        return out;
      });
    set(next);

    const send = async () => {
      try {
        const res = await fetch(`/api/galleries/${token}/photos/${id}/favourite`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favourite: next }) });
        if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.message ?? "That did not save.");
      } catch (e) {
        set(!next);
        setNote(e instanceof Error ? e.message : "That did not save. Check your connection and try again.");
        window.setTimeout(() => setNote(""), 4000);
      }
    };
    queue.current.set(id, (queue.current.get(id) ?? Promise.resolve()).then(send));
  }

  function toggleOnly() {
    setIndex(null);
    setOnly((now) => (now ? null : new Set(picks)));
  }

  const downloadHref = (id: number) => `/api/galleries/${token}/photos/${id}/download`;
  const when = dayLabel(gallery.eventDate);

  return (
    <div className="min-h-dvh bg-white text-ink">
      <header className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pb-6 pt-10 sm:px-6 sm:pt-14">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">{gallery.site.title}</p>
          <h1 className="mt-2 break-words text-[32px] font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-[48px]">{gallery.title}</h1>
          <p className="mt-2 text-sm text-muted">
            {[when, `${total} ${total === 1 ? "picture" : "pictures"}`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {allowFavourites && total > 0 && (picks.size > 0 || only) && (
            <button type="button" onClick={toggleOnly} aria-pressed={only !== null} className={cn(btn, "gap-2 border", only ? "border-red-500 bg-red-500 text-white" : "border-line-strong hover:border-ink/40")}>
              <Heart on={only !== null || picks.size > 0} className="size-4" />
              Favourites · {picks.size}
            </button>
          )}
          {download !== "off" && total > 0 && (
            <a href={`/api/galleries/${token}/download-all`} download onClick={startBundle} aria-disabled={starting} className={cn(btn, "bg-ink text-white hover:opacity-90", starting && "pointer-events-none opacity-70")}>
              {starting ? "Starting your download…" : `Download all ${total}${download === "original" ? " (originals)" : ""}`}
            </a>
          )}
          <button type="button" onClick={() => void share()} className={cn(btn, "border border-line-strong hover:border-ink/40")}>
            {copied ? "Link copied" : "Share this gallery"}
          </button>
        </div>
      </header>

      {total === 0 ? (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-muted sm:px-6">No pictures here yet. Check back soon.</p>
      ) : count === 0 ? (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-muted sm:px-6">No favourites yet. Tap the heart on a picture to keep it here.</p>
      ) : (
        <ul className="mx-auto max-w-6xl columns-2 gap-2 px-2 pb-16 sm:columns-3 sm:gap-3 sm:px-6 lg:columns-4">
          {list.map((p, i) => (
            <li key={p.id} className="relative mb-2 break-inside-avoid sm:mb-3">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Open picture ${i + 1} of ${count}`}
                style={p.width && p.height ? { aspectRatio: `${p.width} / ${p.height}` } : undefined}
                className="block w-full overflow-hidden rounded-[6px] bg-sand"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" loading={i < 8 ? "eager" : "lazy"} decoding="async" className="size-full object-cover transition-transform duration-300 hover:scale-[1.03]" />
              </button>
              {allowFavourites && (
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={picks.has(p.id)}
                  aria-label={picks.has(p.id) ? `Remove picture ${i + 1} from favourites` : `Add picture ${i + 1} to favourites`}
                  className={cn("absolute bottom-2 right-2 flex size-9 items-center justify-center rounded-full shadow-md backdrop-blur-sm transition-transform active:scale-90", picks.has(p.id) ? "bg-white text-red-500" : "bg-black/40 text-white hover:bg-black/60")}
                >
                  <Heart on={picks.has(p.id)} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <footer className="border-t border-line px-4 py-6 text-center text-[13px] text-muted">
        Shared privately by {gallery.site.title}. Please only pass this link to people you trust.
      </footer>

      {note && (
        <p role="status" className="fixed inset-x-4 bottom-5 z-[60] mx-auto w-fit max-w-sm rounded-full bg-ink px-4 py-2.5 text-center text-[13px] font-semibold text-white shadow-lg">{note}</p>
      )}

      {current && (
        <div role="dialog" aria-modal="true" aria-label={`${gallery.title}, picture ${(index ?? 0) + 1} of ${count}`} className="fixed inset-0 z-50 flex flex-col bg-black text-white" onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)} onTouchEnd={onTouchEnd}>
          <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-3 sm:px-5">
            <p className="text-sm font-semibold tabular-nums text-white/80">{(index ?? 0) + 1} / {count}</p>
            <div className="flex items-center gap-2">
              {allowFavourites && (
                <button type="button" onClick={() => toggle(current.id)} aria-pressed={picks.has(current.id)} className={cn(btn, "gap-2", picks.has(current.id) ? "bg-red-500 text-white hover:bg-red-500/90" : "bg-white/15 hover:bg-white/25")}>
                  <Heart on={picks.has(current.id)} className="size-4" />
                  {picks.has(current.id) ? "Favourite" : "Add to favourites"}
                </button>
              )}
              {download !== "off" && (
                <a href={downloadHref(current.id)} download className={cn(btn, "bg-white text-black hover:bg-white/90")}>
                  {download === "original" ? "Download original" : "Download"}
                </a>
              )}
              <button ref={closeButton} type="button" onClick={() => setIndex(null)} className={cn(btn, "bg-white/15 hover:bg-white/25")}>Close</button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-16" onClick={(e) => e.target === e.currentTarget && setIndex(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={current.id} src={current.url} alt={`Picture ${(index ?? 0) + 1} of ${count}`} className="max-h-full max-w-full select-none object-contain" draggable={false} />
            {count > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className="absolute left-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-[26px] leading-none hover:bg-black/70 sm:left-4">‹</button>
                <button type="button" onClick={() => step(1)} aria-label="Next picture" className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-[26px] leading-none hover:bg-black/70 sm:right-4">›</button>
              </>
            )}
          </div>

          {/* Loads the neighbours ahead of time so flicking through feels instant. */}
          {count > 1 && (
            <div aria-hidden="true" className="pointer-events-none absolute size-0 overflow-hidden opacity-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={list[((index ?? 0) + 1) % count].url} alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={list[((index ?? 0) - 1 + count) % count].url} alt="" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
