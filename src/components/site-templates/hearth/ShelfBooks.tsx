import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { ShareButton, Spotlight } from "./Share";
import { ShareBook } from "./ShelfShare";
import { slugsOf } from "./slugs";
import { ShelfRating } from "./ShelfRating";
import { Cover, type Book } from "./Books";
import { isFree, shelfBooks } from "./ShelfParts";
import { LookInside } from "./ShelfLook";
import { OfferNote, OfferPrice, OfferScope, OfferTag } from "./ShelfOffer";
import "./shelf.css";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const meta = (b: Book) => [b.series, b.pages].filter(Boolean).join(" · ");

/** Buy for a priced book, Download for a free one, and a sample to read when the book has one. */
export function Actions({ b, slug, look, basePath = "" }: { b: Book; slug: string; look: boolean; basePath?: string }) {
  const read = safeUrl(b.readUrl);
  const pdf = safeUrl(b.pdfUrl);
  const buy = safeUrl(b.buyUrl);
  const free = isFree(b);
  const primary = free ? (pdf ? { href: pdf, label: "Download PDF" } : null) : buy ? { href: buy, label: "Buy" } : null;
  const secondary = read ? { href: read, label: free ? "Read online" : "Read free sample" } : null;
  return (
    <div className="sh-actions">
      {primary && <a href={primary.href} {...ext} className="hr-btn hr-btn-fill">{primary.label}</a>}
      {secondary && <a href={secondary.href} {...ext} className="hr-btn">{secondary.label}</a>}
      {read && look && <LookInside buyUrl={b.buyUrl} readUrl={b.readUrl} title={b.title ?? "this book"} keepHref={read} keepLabel={free ? "Keep reading" : "Read the free sample"} />}
      {basePath ? <ShareButton param="book" prefix="book" slug={slug} title={b.title ?? "this book"} /> : <ShareBook slug={slug} title={b.title ?? "this book"} />}
    </div>
  );
}

/** A link to the book's own page, or just the tile when the page is not reachable (the builder's preview). */
function Tag({ href, label, children }: { href: string | null; label: string; children: ReactNode }) {
  return href ? <a href={href} className="sh-link" aria-label={`Open ${label}`}>{children}</a> : <>{children}</>;
}

/** Best sellers: each book on a soft gray tile, with its price, an optional old price and tag, its stars, and its buttons. */
export function ShelfGrid({ list, look = true, basePath = "" }: { list: Book[]; look?: boolean; basePath?: string }): ReactNode {
  if (list.length === 0) return null;
  const link = basePath === "";
  const slugs = slugsOf(list.map((b) => b.title), "book");
  return (
    <div className="sh-books">
      <Spotlight param="book" prefix="book" slugs={slugs} />
      {list.map((b, i) => (
        <div key={i} id={`book-${slugs[i]}`} className="an-rv">
          <OfferScope buyUrl={b.buyUrl} readUrl={b.readUrl}>
          <Tag href={link ? `${basePath}/book/${slugs[i]}` : null} label={b.title ?? "this book"}>
            <div className="sh-tile">
              <Cover b={b} i={i} />
              <OfferTag typed={b.badge} />
            </div>
          </Tag>
          <Tag href={link ? `${basePath}/book/${slugs[i]}` : null} label={b.title ?? "this book"}>
            <div className="sh-title"><Words c={b} k="title" /></div>
          </Tag>
          {meta(b) && <div className="sh-meta">{meta(b)}</div>}
          <div className="sh-price">
            <OfferPrice price={b.price} oldPrice={b.oldPrice} free={isFree(b)} />
            <ShelfRating buyUrl={b.buyUrl} readUrl={b.readUrl} />
          </div>
          <OfferNote />
          <Actions b={b} slug={slugs[i]} look={look} basePath={basePath} />
          </OfferScope>
        </div>
      ))}
    </div>
  );
}

/** "Find your next book": four covers beside a few words and two honest numbers, counted from the shelf. */
export function Showcase({ c, site }: { c: Record<string, unknown>; site: PublishedSite }): ReactNode {
  const books = shelfBooks(site);
  const four = books.slice(0, 4);
  const samples = books.filter((b) => safeUrl(b.readUrl)).length;
  const freeBooks = books.filter(isFree).length;
  const stats = [
    { n: books.length, label: books.length === 1 ? "Book" : "Books" },
    ...(samples > 0 ? [{ n: samples, label: samples === 1 ? "Free sample" : "Free samples" }] : []),
    ...(freeBooks > 0 ? [{ n: freeBooks, label: "Free to keep" }] : []),
  ];
  const all = pageHref(site, "books", "#books");
  return (
    <div className="sh-show an-rv">
      <div className="sh-quad">
        {four.length ? four.map((b, i) => <div key={i} className="sh-q"><Cover b={b} i={i} /></div>) : <div className="sh-empty">Add your books and their covers show here.</div>}
      </div>
      <div>
        <h2 className="hr-h m-0 text-[28px] md:text-[34px]"><Words c={c} k="title" fallback="Find your next book here" /></h2>
        {text(c, "intro").trim() && <p className="sh-show-intro"><Words c={c} k="intro" /></p>}
        {books.length > 0 && (
          <div className="sh-stats">
            {stats.map((s) => (
              <span key={s.label}><b>{s.n}</b>{s.label}</span>
            ))}
          </div>
        )}
        <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="See all books" fallbackHref={all} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />
      </div>
    </div>
  );
}
