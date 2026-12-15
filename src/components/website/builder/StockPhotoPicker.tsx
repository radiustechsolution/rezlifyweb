"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pickStockPhoto, searchStockPhotos, type StockPhoto } from "@/lib/site-builder";
import { cn } from "@/lib/utils";

const IDEAS = ["Church", "Worship", "Bible", "Prayer", "Choir", "Family", "Community", "Children", "Food", "Beauty", "Fashion", "Shop"];

/** Search free photos from Pexels and pick one. The photo is copied to the website's own storage, so it keeps working. */
export function StockPhotoPicker({ onPicked, onClose }: { onPicked: (url: string) => Promise<void>; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [photos, setPhotos] = useState<StockPhoto[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [taking, setTaking] = useState<number | string | null>(null);
  const [error, setError] = useState("");
  const [off, setOff] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async (q: string, p: number) => {
    const ticket = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const res = await searchStockPhotos(q, p);
      if (ticket !== latest.current) return;
      setPhotos((all) => (p === 1 ? res.data : [...all, ...res.data]));
      setPage(p);
      setMore(res.hasMore);
    } catch (e) {
      if (ticket !== latest.current) return;
      const status = (e as { status?: number }).status;
      if (status === 503) setOff(true);
      else setError(e instanceof Error ? e.message : "We could not load photos. Please try again.");
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("", 1);
  }, [load]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && taking === null && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose, taking]);

  const search = (q: string) => {
    setQuery(q);
    setAsked(q.trim());
    setPhotos([]);
    void load(q.trim(), 1);
  };

  async function take(p: StockPhoto) {
    setTaking(p.id);
    setError("");
    try {
      const url = await pickStockPhoto(p.id);
      await onPicked(url);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That photo could not be saved. Please try again.");
      setTaking(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Free photos" onClick={() => taking === null && onClose()}>
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-t-[24px] border border-line bg-card text-ink shadow-lift sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="m-0 text-[17px] font-bold">Free photos</h2>
            <p className="m-0 text-[12px] text-muted">From Pixabay and Pexels. Free to use on your website.</p>
          </div>
          <button type="button" onClick={onClose} disabled={taking !== null} aria-label="Close" className="flex size-9 items-center justify-center rounded-full border border-line text-[18px] leading-none hover:bg-sand">×</button>
        </div>

        {off ? (
          <p className="m-0 p-6 text-[14px] text-muted">Free photos are not switched on yet. You can still upload your own.</p>
        ) : (
          <>
            <form
              className="flex shrink-0 gap-2 px-5 pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                search(query);
              }}>
              <input className="h-11 min-w-0 flex-1 rounded-[12px] border border-line-strong bg-transparent px-3 text-[15px]" placeholder="Search, like choir or family" value={query} maxLength={60} onChange={(e) => setQuery(e.target.value)} aria-label="Search photos" />
              <button type="submit" className="h-11 shrink-0 rounded-[12px] bg-ink px-5 text-[14px] font-bold text-card">Search</button>
            </form>
            <div className="flex shrink-0 gap-1.5 overflow-x-auto px-5 py-3">
              {IDEAS.map((w) => (
                <button key={w} type="button" onClick={() => search(w)} className={cn("shrink-0 rounded-full border px-3 py-1 text-[13px] font-semibold", asked.toLowerCase() === w.toLowerCase() ? "border-ink bg-ink text-card" : "border-line hover:bg-sand")}>{w}</button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
              {error && <p role="alert" className="mb-3 mt-0 text-[13px] text-red-600">{error}</p>}
              {!loading && photos.length === 0 && !error && <p className="m-0 py-8 text-center text-[14px] text-muted">No photos found. Try another word.</p>}
              <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3">
                {photos.map((p) => (
                  <li key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-sand">
                    <button type="button" disabled={taking !== null} onClick={() => void take(p)} className="absolute inset-0 size-full cursor-pointer" aria-label={p.alt ? `Use photo: ${p.alt}` : "Use this photo"}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.thumb} alt="" loading="lazy" className="size-full object-cover" />
                    </button>
                    {taking === p.id && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[13px] font-bold text-white">Saving…</span>}
                  </li>
                ))}
              </ul>
              {loading && <p className="m-0 py-4 text-center text-[13px] text-muted">Loading…</p>}
              {more && !loading && (
                <div className="pt-4 text-center">
                  <button type="button" onClick={() => void load(asked, page + 1)} className="rounded-full border border-line-strong px-5 py-2 text-[14px] font-semibold hover:bg-sand">Show more</button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
