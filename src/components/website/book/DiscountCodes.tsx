"use client";

import { useEffect, useState } from "react";
import { fetchCodes, makeCode, removeCode, showCode, type MyCode } from "@/lib/book-discounts";
import { fieldClass, gradientButton, smallButton } from "./BookFrame";

/** Discount codes for a book on sale, like LAUNCH20 for 20% off until Friday. */
export function DiscountCodes({ bookId }: { bookId: number }) {
  const [codes, setCodes] = useState<MyCode[] | null>(null);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("20");
  const [endsOn, setEndsOn] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetchCodes(bookId).then((c) => live && setCodes(c)).catch(() => live && setCodes([]));
    return () => { live = false; };
  }, [bookId]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const pct = Number(percent.replace(/[^\d]/g, ""));
    if (!code.trim()) { setError("Type a code, like LAUNCH20."); return; }
    if (!pct) { setError("Type how much off, like 20."); return; }
    setBusy(true);
    setError("");
    try {
      const made = await makeCode(bookId, { code, percent: pct, endsOn, maxUses: maxUses.replace(/[^\d]/g, "") });
      setCodes((list) => [made, ...(list ?? [])]);
      setCode("");
      setEndsOn("");
      setMaxUses("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function show(id: number, on: boolean) {
    setBusy(true);
    setError("");
    try {
      setCodes(await showCode(bookId, id, on));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code could not be changed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      setCodes(await removeCode(bookId, id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 rounded-[12px] border border-line p-3">
      <div>
        <h3 className="m-0 text-[14px] font-extrabold">Discount codes</h3>
        <p className="m-0 text-[12px] text-muted">Share a code for a launch week or a special reader. Readers type it on the buying page.</p>
      </div>

      <form onSubmit={add} className="flex flex-wrap items-end gap-2">
        <label className="block text-[12px] text-muted">Code
          <input aria-label="Discount code" className={`${fieldClass} mt-0.5 w-32 uppercase text-ink`} value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} placeholder="LAUNCH20" />
        </label>
        <label className="block text-[12px] text-muted">% off
          <input aria-label="Percent off" inputMode="numeric" className={`${fieldClass} mt-0.5 w-16 text-ink`} value={percent} maxLength={2} onChange={(e) => setPercent(e.target.value)} />
        </label>
        <label className="block text-[12px] text-muted">Last day (optional)
          <input aria-label="Last day" type="date" className={`${fieldClass} mt-0.5 text-ink`} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </label>
        <label className="block text-[12px] text-muted">Uses (optional)
          <input aria-label="How many readers can use it" inputMode="numeric" className={`${fieldClass} mt-0.5 w-20 text-ink`} value={maxUses} maxLength={6} onChange={(e) => setMaxUses(e.target.value)} placeholder="50" />
        </label>
        <button type="submit" disabled={busy} className={gradientButton}>Add code</button>
      </form>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}

      {codes && codes.length > 0 && (
        <ul className="m-0 list-none space-y-1 p-0 text-[13px]">
          {codes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-sand px-3 py-2">
              <span>
                <strong>{c.code}</strong> · {c.percent}% off
                {c.endsOn ? ` · until ${new Date(c.endsOn).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}
                {` · used ${c.used}${c.maxUses ? ` of ${c.maxUses}` : ""}`}
                {!c.working ? " · not working" : ""}
              </span>
              <span className="flex flex-wrap items-center gap-3">
                {c.working && (
                  <label className="flex items-center gap-1.5 text-[12px] text-muted" title="Everyone who visits your website will see this code, the percent off and the new price.">
                    <input type="checkbox" checked={Boolean(c.showOnSite)} disabled={busy} onChange={(e) => void show(c.id, e.target.checked)} />
                    Show on my website
                  </label>
                )}
                <button type="button" disabled={busy} className={smallButton} onClick={() => void remove(c.id)}>Delete</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
