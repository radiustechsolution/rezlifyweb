"use client";

import { useEffect, useState } from "react";
import { fetchBook, fetchBooks } from "@/lib/sermon-books";
import { fetchMySale, naira } from "@/lib/book-sales";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { cn } from "@/lib/utils";

type Kind = "sale" | "free" | "private";
type Pick = { id: number; title: string; subtitle: string; author: string; hasCover: boolean; kind: Kind; token: string; price: number; pdf: boolean };

const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

/** The books this person has published, ready to put on their website with one tap: the ones they sell, and the free ones they share. */
export function MyBooksPicker({ rows, busy, onAdd }: { rows: Record<string, unknown>[]; busy: boolean; onAdd: (item: Record<string, unknown>) => void }) {
  const [list, setList] = useState<Pick[] | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { list: books } = await fetchBooks();
        const out: Pick[] = [];
        await Promise.all(
          books
            .filter((b) => b.paid)
            .map(async (b) => {
              const base = { id: b.id, title: b.title, subtitle: b.subtitle ?? "", author: b.author ?? "", hasCover: b.hasPrint };
              try {
                const sale = await fetchMySale(b.id);
                const token = sale.buyPath?.split("/buy/")[1];
                if (sale.price && token) {
                  out.push({ ...base, kind: "sale", token, price: sale.price, pdf: false });
                  return;
                }
              } catch {
                /* not for sale: it may still be shared */
              }
              try {
                const share = (await fetchBook(b.id)).share;
                if (share?.enabled && share.token) out.push({ ...base, kind: "free", token: share.token, price: 0, pdf: share.allowPdf && !share.hasPin });
                else out.push({ ...base, kind: "private", token: "", price: 0, pdf: false });
              } catch {
                /* a book we cannot read is just left out */
              }
            }),
        );
        if (live) setList(out.sort((a, b) => a.id - b.id));
      } catch {
        if (live) setList([]);
      }
    })();
    return () => { live = false; };
  }, []);

  if (list === null) return <p className="m-0 text-[13px] text-muted">Looking for your books…</p>;

  const buyUrl = (p: Pick) => `${MAIN_ORIGIN}/buy/${p.token}`;
  const readUrl = (p: Pick) => `${MAIN_ORIGIN}/read/${p.token}`;
  const onSite = (p: Pick) => rows.some((r) => (p.kind === "sale" ? r.buyUrl === buyUrl(p) : r.readUrl === readUrl(p)));

  const sale = list.filter((p) => p.kind === "sale");
  const free = list.filter((p) => p.kind === "free");
  const waiting = list.filter((p) => p.kind === "private");

  if (list.length === 0) {
    return (
      <p className="m-0 text-[13px] text-muted">
        Your published books appear here, so you can add them with one tap. Write a book and publish it in <a href="/account/website/books" className="font-semibold text-ink underline">Books</a>. To sell it, set a price; to share it free with your members, turn on sharing.
      </p>
    );
  }

  const row = (p: Pick, detail: string, add: () => void) => (
    <li key={p.id} className="flex items-center justify-between gap-2">
      <span className="min-w-0 text-[13px]"><span className="block truncate font-semibold">{p.title}</span><span className="text-muted">{detail}</span></span>
      <button type="button" className={cn(small, "shrink-0")} disabled={busy || onSite(p)} onClick={add}>
        {onSite(p) ? "On your website" : "Add to website"}
      </button>
    </li>
  );

  return (
    <div className="space-y-3 rounded-[12px] border border-line bg-paper p-2.5">
      {sale.length > 0 && (
        <div className="space-y-2">
          <p className="m-0 text-[13px] font-semibold">Your books for sale</p>
          <ul className="m-0 list-none space-y-1.5 p-0">
            {sale.map((p) => row(p, naira(p.price), () => onAdd({ title: p.title, series: "", text: p.subtitle, photo: p.hasCover ? `${MAIN_ORIGIN}/api/buy/${p.token}/cover` : "", price: naira(p.price), pages: "", readUrl: "", pdfUrl: "", buyUrl: buyUrl(p) })))}
          </ul>
        </div>
      )}
      {free.length > 0 && (
        <div className="space-y-2">
          <p className="m-0 text-[13px] font-semibold">Your free books</p>
          <ul className="m-0 list-none space-y-1.5 p-0">
            {free.map((p) => row(p, p.pdf ? "Free to read and download" : "Free to read", () => onAdd({ title: p.title, series: "", text: p.subtitle, photo: p.hasCover ? `${MAIN_ORIGIN}/api/read/${p.token}/cover` : "", price: "Free", pages: "", readUrl: readUrl(p), pdfUrl: p.pdf ? `${MAIN_ORIGIN}/api/read/${p.token}/pdf` : "", buyUrl: "" })))}
          </ul>
        </div>
      )}
      {waiting.length > 0 && (
        <div className="space-y-1.5">
          <p className="m-0 text-[13px] font-semibold">Published, not shared yet</p>
          <ul className="m-0 list-none space-y-1 p-0">
            {waiting.map((p) => (
              <li key={p.id} className="text-[13px] text-muted">
                <span className="font-semibold text-ink">{p.title}</span>: <a href={`/account/website/books/${p.id}`} className="font-semibold text-ink underline">turn on sharing</a> or set a price to add it here.
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
