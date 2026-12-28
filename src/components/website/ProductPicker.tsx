"use client";

import { useEffect, useRef, useState } from "react";
import { addFromMine, fetchMine, type PickRow } from "@/lib/site-products";
import { cn } from "@/lib/utils";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;

/** The most that can be added in one go (the API's limit). */
const MOST = 200;

function about(row: PickRow) {
  const stock = row.soldOut ? "Sold out" : row.stock != null ? `${row.stock} in stock` : "";
  const on = row.here ? "" : row.websites.length ? `On ${row.websites.join(", ")}` : "Not on any website";
  return [naira(row.price), stock, on].filter(Boolean).join(" · ");
}

/** "Add from my products": tick the owner's products to put on the website being edited. Full screen on a phone. */
export function ProductPicker({ onClose, onAdded }: { onClose: () => void; onAdded: (message: string) => void }) {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<PickRow[] | null>(null);
  const [more, setMore] = useState(false);
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setQ(typed.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  useEffect(() => {
    let live = true;
    fetchMine({ page, q })
      .then((r) => {
        if (!live) return;
        setRows((cur) => (page === 1 || !cur ? r.data : [...cur, ...r.data]));
        setMore(r.meta.page < r.meta.lastPage);
        setError("");
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your products."));
    return () => {
      live = false;
    };
  }, [page, q]);

  useEffect(() => {
    search.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = before;
    };
  }, [onClose]);

  const toggle = (id: number) => setTicked((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else if (n.size < MOST) n.add(id); return n; });

  async function add() {
    setBusy(true);
    try {
      const r = await addFromMine([...ticked]);
      onAdded(r.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-6">
      <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 cursor-default bg-black/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Add from my products" className="relative flex h-full w-full flex-col bg-card shadow-xl sm:h-auto sm:max-h-[85vh] sm:max-w-[560px] sm:rounded-[16px]">
        <div className="border-b border-line px-4 pb-3 pt-3.5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-[17px] font-extrabold">Add from my products</h2>
              <p className="m-0 mt-0.5 text-[13px] text-muted">Tick what you want on this website.</p>
            </div>
            <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold hover:border-ink/40">Close</button>
          </div>
          <input ref={search} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={80} placeholder="Search my products" aria-label="Search my products" className="mt-3 h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {error && <p role="alert" className="m-0 px-4 py-3 text-[13px] font-semibold text-red-600">{error}</p>}
          {rows === null ? (
            !error && <p className="m-0 p-8 text-center text-sm text-muted">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="m-0 p-8 text-center text-sm text-muted">{q ? "No product matches that." : "You have no products yet. Close this and press “+ New product”."}</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {rows.map((row) => (
                <li key={row.id} className="border-b border-line last:border-b-0">
                  <label className={cn("flex items-center gap-3 px-4 py-2.5", row.here ? "bg-sand/60" : "cursor-pointer hover:bg-sand/40")}>
                    <input type="checkbox" className="size-4 shrink-0" disabled={row.here || busy} checked={row.here || ticked.has(row.id)} onChange={() => toggle(row.id)} aria-label={row.name} />
                    {row.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={row.photo} alt="" loading="lazy" className="size-11 shrink-0 rounded-[8px] border border-line-strong object-cover" />
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-[8px] border border-dashed border-line-strong text-[10px] text-muted">Photo</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-bold">{row.name}</span>
                      <span className="block truncate text-[12px] text-muted">{about(row)}</span>
                    </span>
                    {row.here && <span className="shrink-0 text-[12px] font-semibold text-muted">Already here</span>}
                  </label>
                </li>
              ))}
            </ul>
          )}
          {more && (
            <div className="p-3 text-center">
              <button type="button" onClick={() => setPage(page + 1)} className="text-[13px] font-semibold underline">Show more</button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <span className="text-[13px] font-semibold text-muted">{ticked.size} ticked</span>
          <button type="button" disabled={busy || ticked.size === 0} onClick={() => void add()} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-40">
            {busy ? "Adding…" : ticked.size === 1 ? "Add 1 product" : `Add ${ticked.size || ""} products`.replace("  ", " ")}
          </button>
        </div>
      </div>
    </div>
  );
}
