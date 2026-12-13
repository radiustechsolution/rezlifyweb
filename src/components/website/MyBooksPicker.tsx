"use client";

import { useEffect, useState } from "react";
import { fetchBooks } from "@/lib/sermon-books";
import { fetchMySale, nairaFromKobo, naira } from "@/lib/book-sales";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { cn } from "@/lib/utils";

type Pick = { id: number; title: string; subtitle: string; author: string; hasCover: boolean; token: string; price: number };

const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

/** The books this person is selling, ready to put on their website with one tap. */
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
              try {
                const sale = await fetchMySale(b.id);
                const token = sale.buyPath?.split("/buy/")[1];
                if (sale.price && token) out.push({ id: b.id, title: b.title, subtitle: b.subtitle ?? "", author: b.author ?? "", hasCover: b.hasPrint, token, price: sale.price });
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
  const onSite = (p: Pick) => rows.some((r) => r.buyUrl === buyUrl(p));

  if (list.length === 0) {
    return (
      <p className="m-0 text-[13px] text-muted">
        Books you sell appear here, so you can add them with one tap. Write a book, publish it and set its price in <a href="/account/website/books" className="font-semibold text-ink underline">Books</a>.
      </p>
    );
  }

  return (
    <div className="space-y-2 rounded-[12px] border border-line bg-paper p-2.5">
      <p className="m-0 text-[13px] font-semibold">Your books for sale</p>
      <ul className="m-0 list-none space-y-1.5 p-0">
        {list.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2">
            <span className="min-w-0 text-[13px]"><span className="block truncate font-semibold">{p.title}</span><span className="text-muted">{naira(p.price)}</span></span>
            <button type="button" className={cn(small, "shrink-0")} disabled={busy || onSite(p)} onClick={() => onAdd({ title: p.title, series: "", text: p.subtitle, photo: p.hasCover ? `${MAIN_ORIGIN}/api/buy/${p.token}/cover` : "", price: naira(p.price), pages: "", readUrl: "", pdfUrl: "", buyUrl: buyUrl(p) })}>
              {onSite(p) ? "On your website" : "Add to website"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
