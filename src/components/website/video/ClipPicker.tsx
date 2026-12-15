"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { searchClips, searchPhotos, type Clip, type Photo } from "@/lib/video-maker";
import { fieldClass, smallButton } from "../book/BookFrame";

type Item = { key: string; thumb: string; alt: string; badge: string; clip?: Clip; photo?: Photo };

/** Search the free clips and photos and pick one for a scene. */
export function ClipPicker({ start, photosFirst, onPickClip, onPickPhoto, onClose }: { start: string; photosFirst: boolean; onPickClip: (clip: Clip) => void; onPickPhoto: (photo: Photo) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"photo" | "clip">(photosFirst ? "photo" : "clip");
  const [q, setQ] = useState(start);
  const [asked, setAsked] = useState(start);
  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load = useCallback(async (which: "photo" | "clip", term: string, p: number) => {
    const ticket = ++latest.current;
    setLoading(true);
    setError("");
    try {
      let list: Item[];
      let hasMore: boolean;
      if (which === "photo") {
        const res = await searchPhotos(term, p);
        list = res.data.map((x) => ({ key: `p${x.id}`, thumb: x.thumb, alt: x.alt, badge: "Photo", photo: x }));
        hasMore = res.hasMore;
      } else {
        const res = await searchClips(term, p);
        list = res.data.map((x) => ({ key: `c${x.id}`, thumb: x.thumb, alt: x.alt, badge: `${x.duration}s`, clip: x }));
        hasMore = res.hasMore;
      }
      if (ticket !== latest.current) return;
      setItems((all) => (p === 1 ? list : [...all, ...list]));
      setPage(p);
      setMore(hasMore);
      setAsked(term);
    } catch (e) {
      if (ticket === latest.current) {
        setItems([]);
        setError((e as { status?: number }).status === 503 ? (which === "photo" ? "Photos are not switched on yet." : "Stock clips are not switched on yet.") : e instanceof Error ? e.message : "Nothing could be loaded.");
      }
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => { void load(tab, start, 1); }, [load, tab, start]);

  return (
    <div className="space-y-2 rounded-[12px] border border-line bg-card p-3">
      <div role="tablist" aria-label="Where from" className="flex gap-1.5">
        {(["photo", "clip"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setItems([]); setTab(t); }} className={cn("rounded-full border px-3 py-1 text-[13px] font-semibold", tab === t ? "border-ink bg-ink/5" : "border-line-strong text-muted")}>
            {t === "photo" ? "Photos" : "Clips"}
          </button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void load(tab, q.trim(), 1); }} className="flex gap-2">
        <input aria-label="Search" className={fieldClass} value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="For example: african woman baking" />
        <button type="submit" className={smallButton}>Search</button>
        <button type="button" onClick={onClose} className={smallButton}>Close</button>
      </form>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
      {!error && !loading && items.length === 0 && <p className="m-0 text-[13px] text-muted">Nothing found for “{asked}”. Try another word.</p>}
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4">
        {items.map((it) => (
          <li key={it.key} className="relative aspect-video overflow-hidden rounded-[8px] bg-sand">
            <button type="button" onClick={() => (it.photo ? onPickPhoto(it.photo) : it.clip && onPickClip(it.clip))} className="absolute inset-0 size-full cursor-pointer" aria-label={it.alt ? `Use: ${it.alt}` : "Use this one"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.thumb} alt="" loading="lazy" className="size-full object-cover" />
              <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 text-[11px] font-semibold text-white">{it.badge}</span>
            </button>
          </li>
        ))}
      </ul>
      {loading && <p className="m-0 text-[13px] text-muted">Looking…</p>}
      {more && !loading && <button type="button" onClick={() => void load(tab, asked, page + 1)} className={smallButton}>Show more</button>}
      <p className="m-0 text-[12px] text-muted">{tab === "photo" ? "Free photos from Unsplash. The photographer is credited at the end of the video." : "Free clips from Pixabay."}</p>
    </div>
  );
}
