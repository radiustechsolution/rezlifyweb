import type { ReactNode } from "react";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { Cover } from "./Books";
import { buyLink, isFree, shelfBooks } from "./ShelfParts";
import "./shelf.css";

/** Shelf's opening, in four layouts: covers stacked beside the words, a centred title above one large cover, the author's photo with the book on it, or a dark spotlight panel. */
export function ShelfHero({ section, site }: { section: PublishedSection; site: PublishedSite }): ReactNode {
  const look = section.variant === "center" || section.variant === "author" || section.variant === "spotlight" ? section.variant : "stack";
  const c = section.content;
  const books = shelfBooks(site);
  const front = books[0] ?? null;
  const stack = books.slice(0, 3);
  const eyebrow = text(c, "eyebrow").trim();
  const intro = text(c, "intro").trim();
  const end = text(c, "headlineEnd").trim();
  const list = pageHref(site, "books", "#books");
  const buy = buyLink(front, list);
  const read = safeUrl(front?.readUrl) || list;
  const photo = safeUrl(c.photo);
  const edge = c.width === "edge";
  const facts = [front?.price && front.price.trim() ? (isFree(front) ? "Free" : front.price.trim()) : "", front?.pages?.trim() ?? "", safeUrl(front?.readUrl) ? "Free sample to read" : ""].filter(Boolean);

  return (
    <section id="top" className={`sh-hero${edge ? " sh-edge" : ""}`}>
      <div className={edge ? "an-bleed" : "an-wrap"}>
        <div className={`sh-panel sh-${look}${edge ? " sh-panel-edge" : ""}`}>
          <div className={edge ? "an-wrap sh-edge-in" : "sh-in"}>
          <div className="sh-grid">
            <div className="sh-copy">
              {eyebrow && <p className="sh-eyebrow">{eyebrow}</p>}
              <h1 className="sh-name">
                <Words c={c} k="headlineStart" fallback="Your name" />
                {end && <> <span className="sh-acc"><Words c={c} k="headlineEnd" /></span></>}
              </h1>
              {intro && <p className="sh-intro"><Words c={c} k="intro" /></p>}
              <div className="sh-buttons">
                <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Buy now" fallbackHref={buy} className="hr-btn" filled={look === "spotlight" ? { background: "#fff", color: "#101012" } : { background: "var(--an-btn)", color: "var(--an-btnt)" }} arrow={false} />
                <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Read free sample" fallbackHref={read} defaultLook="outline" className="hr-btn" outline={{ borderColor: look === "spotlight" ? "rgba(255,255,255,.5)" : "var(--hr-btnline)" }} arrow={false} />
              </div>
              {facts.length > 0 && <ul className="sh-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
            </div>
            {look === "author" ? (
              <div className="sh-who">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {photo ? <img src={photo} alt="" className="sh-photo" /> : <div className="sh-photo sh-photo-empty">Your photo</div>}
                {front && <Cover b={front} i={0} className="sh-onphoto" />}
              </div>
            ) : (
              <div className={look === "stack" ? "sh-stack" : "sh-one"}>
                {(look === "stack" ? stack : stack.slice(0, 1)).length ? (look === "stack" ? stack : stack.slice(0, 1)).map((b, i) => <Cover key={i} b={b} i={i} className={`sh-c${i}`} />) : <div className="sh-empty">Add a book to your shelf and its cover shows here.</div>}
              </div>
            )}
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
