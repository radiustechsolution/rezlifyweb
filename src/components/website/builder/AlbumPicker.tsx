"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { addGallery, fetchGalleries, saveGallery, type Gallery } from "@/lib/site-galleries";
import { cn } from "@/lib/utils";
import { fieldClass, smallButton } from "./Group";

/** The owner's own galleries, each with a switch that shows it on this website. Nothing is shown until one is switched on. */
export function AlbumPicker({ siteId, busy }: { siteId: string; busy: boolean }) {
  const [list, setList] = useState<Gallery[] | null>(null);
  const [working, setWorking] = useState<number | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");

  const load = useCallback(() => {
    fetchGalleries().then(setList).catch(() => setError("We could not load your galleries. Please try again."));
  }, []);
  useEffect(load, [load]);

  const toggle = async (g: Gallery) => {
    setWorking(g.id);
    setError(null);
    try {
      const updated = await saveGallery(g.id, { showcase_site_id: g.showcaseSiteId === siteId ? null : siteId });
      setList((all) => all?.map((x) => (x.id === g.id ? updated : x)) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Please try again.");
    } finally {
      setWorking(null);
    }
  };

  const create = async () => {
    if (!title.trim()) return;
    setWorking("new");
    setError(null);
    try {
      const made = await addGallery({ title: title.trim(), showcase_site_id: siteId });
      setList((all) => [made, ...(all ?? [])]);
      setTitle("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not make the album. Please try again.");
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="m-0 text-[13px] text-muted">
        Switch on the galleries you want visitors to see. Everything else stays private. Pictures are added in <Link href="/account/website/galleries" className="font-semibold text-ink underline">Galleries</Link>.
      </p>

      {list === null && !error && <p className="m-0 text-[13px] text-muted">Loading your galleries…</p>}
      {list?.length === 0 && <p className="m-0 text-[13px] text-muted">You have no galleries yet. Make your first album below.</p>}

      {list && list.length > 0 && (
        <ul className="m-0 list-none space-y-2 p-0">
          {list.map((g) => {
            const on = g.showcaseSiteId === siteId;
            const elsewhere = Boolean(g.showcaseSiteId) && !on;
            return (
              <li key={g.id} className="flex items-center gap-3 rounded-[12px] border border-line p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.cover ? <img src={g.cover} alt="" className="size-12 flex-none rounded-[8px] object-cover" /> : <span className="size-12 flex-none rounded-[8px] bg-brand-500/10" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold">{g.title}</span>
                  <span className="block text-[12px] text-muted">
                    {g.photoCount} {g.photoCount === 1 ? "photo" : "photos"}
                    {g.pin ? " · Locked with a PIN" : ""}
                    {elsewhere ? " · Shown on another website" : ""}
                  </span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Show ${g.title} on my website`}
                  disabled={busy || working !== null}
                  onClick={() => void toggle(g)}
                  className={cn("relative h-6 w-11 flex-none rounded-full border-0 transition-colors disabled:opacity-60", on ? "bg-brand-500" : "bg-line-strong")}
                >
                  <span className={cn("absolute top-0.5 size-5 rounded-full bg-white transition-all", on ? "left-[22px]" : "left-0.5")} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {list?.some((g) => g.pin && g.showcaseSiteId === siteId) && (
        <p className="m-0 text-[12.5px] text-muted">A locked album shows its name and a padlock. Its pictures open on its own page, after the visitor types the PIN.</p>
      )}

      <div>
        <p className="m-0 text-sm font-semibold">New album</p>
        <div className="mt-1.5 flex gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Album name, like Youth camp" className={fieldClass} onKeyDown={(e) => e.key === "Enter" && void create()} />
          <button type="button" className={cn(smallButton, "h-10 flex-none px-3.5")} disabled={busy || working !== null || !title.trim()} onClick={() => void create()}>
            {working === "new" ? "Making…" : "Make it"}
          </button>
        </div>
        <p className="m-0 mt-1.5 text-[12px] text-muted">It is shown on this website straight away. Add its pictures in Galleries.</p>
      </div>

      {error && <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}
