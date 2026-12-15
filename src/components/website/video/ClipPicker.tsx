"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { searchClips, type Clip } from "@/lib/video-maker";
import { fieldClass, smallButton } from "../book/BookFrame";

/** Search the free stock clips and pick one for a scene. */
export function ClipPicker({ start, onPick, onClose }: { start: string; onPick: (clip: Clip) => void; onClose: () => void }) {
  const [q, setQ] = useState(start);
  const [asked, setAsked] = useState(start);
  const [clips, setClips] = useState<Clip[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load = useCallback(async (term: string, p: number) => {
    const ticket = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const res = await searchClips(term, p);
      if (ticket !== latest.current) return;
      setClips((all) => (p === 1 ? res.data : [...all, ...res.data]));
      setPage(p);
      setMore(res.hasMore);
      setAsked(term);
    } catch (e) {
      if (ticket === latest.current) setError(e instanceof Error ? e.message : "The clips could not be loaded.");
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => { void load(start, 1); }, [load, start]);

  return (
    <div className="space-y-2 rounded-[12px] border border-line bg-card p-3">
      <form onSubmit={(e) => { e.preventDefault(); void load(q.trim(), 1); }} className="flex gap-2">
        <input aria-label="Search clips" className={fieldClass} value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="Search free clips, for example bread" />
        <button type="submit" className={smallButton}>Search</button>
        <button type="button" onClick={onClose} className={smallButton}>Close</button>
      </form>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
      {!error && !loading && clips.length === 0 && <p className="m-0 text-[13px] text-muted">No clips found for “{asked}”. Try another word.</p>}
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4">
        {clips.map((c) => (
          <li key={c.id} className="relative aspect-video overflow-hidden rounded-[8px] bg-sand">
            <button type="button" onClick={() => onPick(c)} className="absolute inset-0 size-full cursor-pointer" aria-label={c.alt ? `Use clip: ${c.alt}` : "Use this clip"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumb} alt="" loading="lazy" className="size-full object-cover" />
              <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 text-[11px] font-semibold text-white">{c.duration}s</span>
            </button>
          </li>
        ))}
      </ul>
      {loading && <p className="m-0 text-[13px] text-muted">Looking…</p>}
      {more && !loading && <button type="button" onClick={() => void load(asked, page + 1)} className={smallButton}>Show more</button>}
      <p className="m-0 text-[12px] text-muted">Free clips from Pixabay.</p>
    </div>
  );
}
