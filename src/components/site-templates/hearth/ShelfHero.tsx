import type { ReactNode } from "react";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { Cover } from "./Books";
import { buyLink, isFree, shelfBooks } from "./ShelfParts";
import "./shelf.css";

/** Shelf's opening: the headline and two buttons beside the latest books, stacked so the first one is in front. */
export function ShelfHero({ section, site }: { section: PublishedSection; site: PublishedSite }): ReactNode {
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
  const facts = [front?.price && front.price.trim() ? (isFree(front) ? "Free" : front.price.trim()) : "", front?.pages?.trim() ?? "", safeUrl(front?.readUrl) ? "Free sample to read" : ""].filter(Boolean);

  return (
    <section id="top" className="sh-hero">
      <div className="an-wrap">
        <div className="sh-panel">
          <div className="sh-grid">
            <div className="sh-copy">
              {eyebrow && <p className="sh-eyebrow">{eyebrow}</p>}
              <h1 className="sh-name">
                <Words c={c} k="headlineStart" fallback="Your name" />
                {end && <> <span className="sh-acc"><Words c={c} k="headlineEnd" /></span></>}
              </h1>
              {intro && <p className="sh-intro"><Words c={c} k="intro" /></p>}
              <div className="sh-buttons">
                <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Buy now" fallbackHref={buy} className="hr-btn" filled={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} arrow={false} />
                <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Read free sample" fallbackHref={read} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />
              </div>
              {facts.length > 0 && <ul className="sh-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
            </div>
            <div className="sh-stack">
              {stack.length ? stack.map((b, i) => <Cover key={i} b={b} i={i} className={`sh-c${i}`} />) : <div className="sh-empty">Add a book to your shelf and its cover shows here.</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
