"use client";

import { useEffect, useState } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { OfferPrice } from "./ShelfOffer";

type Page = {
  rating: number | null;
  ratingCount: number;
  totalChapters: number;
  chapters: { title: string; free: boolean }[];
  first: { chapter: string; paragraphs: string[]; more: boolean } | null;
};

const Star = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ fill: "var(--hr-acc)", stroke: "var(--hr-acc)" }} strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" /></svg>
);

/** The parts of a book's page that come from the book itself: what readers think, what is inside, and its first page. Each shows only when the book has something for it. */
export function BookExtras({ token, parts, keepHref, keepLabel }: { token: string; parts: { reviews: boolean; contents: boolean; first: boolean }; keepHref: string | null; keepLabel: string }) {
  const [d, setD] = useState<Page | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${MAIN_ORIGIN}/api/book-page/${token}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ page: Page | null }>) : null))
      .then((r) => { if (live && r?.page) setD(r.page); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [token]);
  if (!d) return null;

  const rated = parts.reviews && d.rating != null && d.ratingCount > 0;
  const toc = parts.contents && d.chapters.length > 0;
  const hidden = Math.max(d.totalChapters - d.chapters.length, 0);
  const first = parts.first && d.first && d.first.paragraphs.length > 0 ? d.first : null;
  return (
    <>
      {rated && (
        <section className="sh-bp-sec" aria-label="What readers think">
          <h2>What readers think</h2>
          <div className="sh-rate">
            <b>{d.rating!.toFixed(1)}</b>
            <div>
              <div className="sh-rate-stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <Star key={i} />)}</div>
              <div className="sh-bp-meta">Out of 5, from {d.ratingCount} {d.ratingCount === 1 ? "reader" : "readers"}</div>
            </div>
          </div>
        </section>
      )}
      {toc && (
        <section className="sh-bp-sec" aria-label="Contents">
          <h2>Contents</h2>
          <ul className="sh-toc">
            {d.chapters.map((c, i) => (
              <li key={i}><span>{c.title || `Chapter ${i + 1}`}</span>{c.free && <em>Free to read</em>}</li>
            ))}
            {hidden > 0 && <li><span className="sh-bp-meta">And {hidden} more {hidden === 1 ? "chapter" : "chapters"} in the full book</span></li>}
          </ul>
        </section>
      )}
      {first && (
        <section className="sh-bp-sec" aria-label="The first page">
          <h2>Read the first page</h2>
          <div className={`sh-fp${first.more ? " sh-fade" : ""}`}>
            {first.chapter && <h3>{first.chapter}</h3>}
            {first.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          {keepHref && <a href={keepHref} className="hr-btn" target="_blank" rel="noopener noreferrer" style={{ marginTop: 14 }}>{keepLabel}</a>}
        </section>
      )}
    </>
  );
}

/** On a phone: the price and the buy button stay at the bottom of the screen while the page scrolls. */
export function BuyBar({ title, buy, label, price, oldPrice, free }: { title: string; buy: string; label: string; price?: string; oldPrice?: string; free: boolean }) {
  return (
    <div className="sh-bar">
      <div className="sh-bar-in">
        <span className="sh-bar-t">{title}</span>
        <span className="sh-bar-p"><OfferPrice price={price} oldPrice={oldPrice} free={free} /></span>
      </div>
      <a href={buy} className="hr-btn hr-btn-fill" target="_blank" rel="noopener noreferrer">{label}</a>
    </div>
  );
}
