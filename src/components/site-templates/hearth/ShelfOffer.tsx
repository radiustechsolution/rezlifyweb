"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";

type Offer = { code: string; percent: number; original: number; final: number; endsOn: string | null };

const OfferContext = createContext<Offer | null>(null);

/** The book's token, from its buying or reading link. */
const tokenOf = (...urls: (string | undefined)[]) => {
  for (const u of urls) {
    const m = (u ?? "").match(/\/(?:buy|read)\/([a-z0-9]{10})(?:[/?#]|$)/);
    if (m) return m[1];
  }
  return null;
};

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

/** Asks, each time the page opens, whether the author is showing a discount for this book, and shares the answer with the tile's price, tag and note. */
export function OfferScope({ buyUrl, readUrl, children }: { buyUrl?: string; readUrl?: string; children: ReactNode }) {
  const token = tokenOf(buyUrl, readUrl);
  const [offer, setOffer] = useState<Offer | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    fetch(`${MAIN_ORIGIN}/api/book-offer/${token}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ offer: Offer | null }>) : null))
      .then((d) => { if (live && d?.offer) setOffer(d.offer); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [token]);

  return <OfferContext.Provider value={offer}>{children}</OfferContext.Provider>;
}

/** The tag on the tile: "Save 20%" while an offer runs, otherwise the tag the author typed. */
export function OfferTag({ typed }: { typed?: string }) {
  const offer = useContext(OfferContext);
  if (offer) return <span className="sh-badge sh-badge-offer">Save {offer.percent}%</span>;
  return (typed ?? "").trim() ? <span className="sh-badge">{typed}</span> : null;
}

/** The price: the discounted price with the usual one struck out while an offer runs, otherwise the price the author typed. */
export function OfferPrice({ price, oldPrice, free }: { price?: string; oldPrice?: string; free: boolean }) {
  const offer = useContext(OfferContext);
  if (offer && !free) return (<><span>{naira(offer.final)}</span><s>{naira(offer.original)}</s></>);
  return (
    <>
      <span style={{ color: free ? "var(--hr-acc)" : "inherit" }}>{free ? "Free" : price}</span>
      {!free && (oldPrice ?? "").trim() && <s>{oldPrice}</s>}
    </>
  );
}

/** "Use code LAUNCH20 at checkout", under the price while an offer runs. */
export function OfferNote() {
  const offer = useContext(OfferContext);
  if (!offer) return null;
  const until = offer.endsOn ? ` until ${new Date(offer.endsOn).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : "";
  return <div className="sh-offer">Use code <b>{offer.code}</b> at checkout{until}</div>;
}
