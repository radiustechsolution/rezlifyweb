"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteAlbum } from "@/lib/server/sites";

const dateOf = (d: string | null) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

const Lock = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);

/** One album as a picture: its cover (or a plain tile), whether it is locked, and how many pictures it holds. */
function Tile({ a, className, onOpen, large }: { a: SiteAlbum; className?: string; onOpen: () => void; large?: boolean }) {
  const inner = (
    <>
      {a.cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.cover} alt="" loading="lazy" className="hr-img" />}
      {a.locked && <span className="hr-badge left-3 top-3 inline-flex items-center gap-1.5"><Lock />PIN</span>}
      <span className="hr-badge bottom-3 right-3">{a.count} {a.count === 1 ? "photo" : "photos"}</span>
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3.5 pt-12 text-left text-white">
        <span className={`block font-bold leading-tight ${large ? "text-[22px]" : "text-[16px]"}`}>{a.title}</span>
        {a.eventDate && <span className="mt-0.5 block text-[12.5px] opacity-80">{dateOf(a.eventDate)}</span>}
      </span>
    </>
  );
  const cls = `hr-pic hr-onp relative block w-full cursor-pointer overflow-hidden rounded-[18px] border-0 p-0 ${className ?? ""}`;
  // An album with pictures opens right here; a locked one, or one with none to show, goes to its own page.
  return a.photos.length > 0 && !a.locked ? (
    <button type="button" className={cls} onClick={onOpen} aria-label={`Open ${a.title}`}>{inner}</button>
  ) : (
    <a href={a.url} className={cls} aria-label={a.locked ? `${a.title}, needs a PIN` : a.title}>{inner}</a>
  );
}

/** The pictures of one album, full size, on top of the page. Arrow keys and Escape work. */
function Viewer({ a, start, onClose }: { a: SiteAlbum; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = a.photos.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [go, onClose]);

  const btn = "absolute top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white/15 text-xl text-white hover:bg-white/25";
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90" role="dialog" aria-modal="true" aria-label={a.title} onClick={onClose}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 text-white" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0"><div className="truncate text-[17px] font-bold">{a.title}</div><div className="text-[13px] opacity-70">{i + 1} of {n}</div></div>
        <div className="flex items-center gap-2.5">
          <a href={a.url} className="rounded-full border border-white/40 px-4 py-2 text-sm font-bold text-white no-underline hover:bg-white/10">Open full album</a>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/15 text-lg text-white hover:bg-white/25">✕</button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.photos[i].url} alt={`${a.title}, picture ${i + 1}`} className="max-h-full max-w-full rounded-[10px] object-contain" onClick={(e) => e.stopPropagation()} />
        {n > 1 && (
          <>
            <button type="button" aria-label="Previous picture" className={`${btn} left-3`} onClick={(e) => { e.stopPropagation(); go(-1); }}>‹</button>
            <button type="button" aria-label="Next picture" className={`${btn} right-3`} onClick={(e) => { e.stopPropagation(); go(1); }}>›</button>
          </>
        )}
      </div>
    </div>
  );
}

/** Heights for the staggered layout, repeated down the page (phone, then wider screens). */
const MASONRY_HEIGHTS = ["h-[170px] md:h-[250px]", "h-[130px] md:h-[190px]", "h-[150px] md:h-[220px]", "h-[190px] md:h-[270px]", "h-[120px] md:h-[180px]"];

/** The albums as cards, a sliding strip, one big tile with the rest around it, or a staggered pinboard. */
export function AlbumView({ albums, layout, sample }: { albums: SiteAlbum[]; layout: string; sample?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const tile = (a: SiteAlbum, k: number, className?: string, large?: boolean) => (
    <Tile key={k} a={a} className={className} large={large} onOpen={() => !sample && setOpen(k)} />
  );

  return (
    <div>
      {layout === "strip" ? (
        <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
          {albums.map((a, k) => <div key={k} className="w-[270px] flex-none snap-start md:w-[320px]">{tile(a, k, "h-[200px] md:h-[240px]")}</div>)}
        </div>
      ) : layout === "masonry" ? (
        <div className="columns-2 gap-3 md:columns-3 md:gap-4">
          {albums.map((a, k) => <div key={k} className="mb-3 break-inside-avoid md:mb-4">{tile(a, k, MASONRY_HEIGHTS[k % MASONRY_HEIGHTS.length])}</div>)}
        </div>
      ) : layout === "mosaic" ? (
        <div className="grid auto-rows-[150px] grid-cols-2 gap-3 md:auto-rows-[200px] md:grid-cols-4">
          {albums.slice(0, 5).map((a, k, all) => {
            // Fill the grid whatever the count: the first is big; with fewer than five the last ones stretch.
            const n = all.length;
            const stretch = k > 0 && ((n === 4 && k === 3) || (n === 3) || (n === 2));
            const tall = n === 2 && k === 1;
            return tile(a, k, k === 0 ? "h-full md:col-span-2 md:row-span-2" : `h-full ${stretch ? "md:col-span-2" : ""} ${tall ? "md:row-span-2" : ""}`, k === 0);
          })}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a, k) => <div key={k} className="an-rv">{tile(a, k, "h-[230px]")}</div>)}
        </div>
      )}
      {open !== null && albums[open] && <Viewer a={albums[open]} start={0} onClose={close} />}
    </div>
  );
}
