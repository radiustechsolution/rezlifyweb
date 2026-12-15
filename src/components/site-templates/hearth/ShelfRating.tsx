"use client";

import { useEffect, useState } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";

type Rating = { rating: number | null; ratingCount: number };

/** The book's token, from its buying or reading link. */
const tokenOf = (...urls: (string | undefined)[]) => {
  for (const u of urls) {
    const m = (u ?? "").match(/\/(?:buy|read)\/([a-z0-9]{10})(?:[/?#]|$)/);
    if (m) return m[1];
  }
  return null;
};

/** A small "4.5 (12)" beside a book's price on the shelf. It asks for the rating each time the page opens, so it is always current, and shows nothing until the book has a review. */
export function ShelfRating({ buyUrl, readUrl }: { buyUrl?: string; readUrl?: string }) {
  const token = tokenOf(buyUrl, readUrl);
  const [r, setR] = useState<Rating | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    fetch(`${MAIN_ORIGIN}/api/book-rating/${token}`)
      .then((res) => (res.ok ? (res.json() as Promise<Rating>) : null))
      .then((d) => { if (live && d) setR(d); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [token]);

  if (!r || r.rating == null || r.ratingCount < 1) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 text-[12.5px] font-semibold" style={{ color: "var(--an-mu)" }} title={`${r.rating.toFixed(1)} out of 5, from ${r.ratingCount} ${r.ratingCount === 1 ? "review" : "reviews"}`}>
      <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" style={{ fill: "var(--hr-acc)", stroke: "var(--hr-acc)" }} strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" /></svg>
      <span>{r.rating.toFixed(1)} ({r.ratingCount})</span>
    </span>
  );
}
