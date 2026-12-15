"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { fetchMySale, naira, nairaFromKobo, saveSalePrice, type MySale } from "@/lib/book-sales";
import { studioHref } from "@/lib/studio-host";
import { fieldClass, gradientButton, smallButton } from "./BookFrame";
import { DiscountCodes } from "./DiscountCodes";

/** Sell a published book: the price, the link readers buy from, and what has sold. */
export function SellBox({ bookId }: { bookId: number }) {
  const [sale, setSale] = useState<MySale | null>(null);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    let live = true;
    fetchMySale(bookId)
      .then((s) => { if (live) { setSale(s); setPrice(s.price ? String(s.price) : ""); } })
      .catch((e) => live && setError(e instanceof Error ? e.message : "Selling could not be opened."));
    return () => { live = false; };
  }, [bookId]);

  async function save(next: number | null) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const s = await saveSalePrice(bookId, next);
      setSale(s);
      setPrice(s.price ? String(s.price) : "");
      setNote(next === null ? "This book is no longer for sale." : "Saved. Readers can buy it with the link below.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The price could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(price.replace(/[^\d]/g, ""));
    if (!n) { setError("Type a price in naira, for example 3000."); return; }
    void save(n);
  }

  const link = sale?.buyPath ? `${MAIN_ORIGIN}${sale.buyPath}` : "";

  return (
    <section className="space-y-3 rounded-[14px] border border-line p-4">
      <div>
        <h2 className="m-0 text-[15px] font-extrabold">Sell this book</h2>
        <p className="m-0 text-[13px] text-muted">Readers pay on Paystack and download the PDF. Rezlify keeps a small fee from each sale and pays you the rest into your bank account.</p>
      </div>

      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <label className="block text-[12px] text-muted">Price (₦)
          <input aria-label="Book price in naira" inputMode="numeric" className={`${fieldClass} mt-0.5 w-40 text-ink`} value={price} maxLength={8} onChange={(e) => setPrice(e.target.value)} placeholder="3000" />
        </label>
        <button type="submit" disabled={busy} className={gradientButton}>{busy ? "Saving…" : sale?.price ? "Change price" : "Start selling"}</button>
        {sale?.price ? <button type="button" disabled={busy} onClick={() => void save(null)} className={smallButton}>Stop selling</button> : null}
      </form>

      {link && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <input readOnly aria-label="Link to buy this book" value={link} onFocus={(e) => e.currentTarget.select()} className={`${fieldClass} min-w-0 flex-1 text-ink`} />
          <button type="button" className={smallButton} onClick={() => void navigator.clipboard?.writeText(link).then(() => setNote("Link copied."))}>Copy link</button>
        </div>
      )}

      {sale && sale.sold > 0 && (
        <div className="rounded-[12px] bg-sand px-4 py-3 text-[13px]">
          <p className="m-0 font-bold">{sale.sold} sold, {nairaFromKobo(sale.earned)} for you</p>
          <ul className="m-0 mt-1 list-none space-y-0.5 p-0 text-muted">
            {sale.recent.map((r, i) => (
              <li key={i}>{r.paidAt ? new Date(r.paidAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : ""} · {r.buyer} · {nairaFromKobo(r.authorAmount)}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="m-0 text-[12px] text-muted">
        Money is paid into the bank account you add on the{" "}
        <Link href={studioHref("/account/website/payouts")} className="font-semibold underline">Get paid</Link> page. {sale?.price ? `Your price is ${naira(sale.price)}.` : ""}
      </p>
      {sale?.price ? <DiscountCodes bookId={bookId} /> : null}
      {note && <p role="status" className="m-0 text-[13px] font-semibold">{note}</p>}
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
    </section>
  );
}
