import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { isOn, pageHref, safeUrl, text } from "../anchor/helpers";
import { Cover } from "./Books";
import { Actions } from "./ShelfBooks";
import { isFree } from "./ShelfParts";
import { ShelfRating } from "./ShelfRating";
import { OfferNote, OfferPrice, OfferScope, OfferTag } from "./ShelfOffer";
import { BookExtras, BuyBar } from "./ShelfBookExtras";
import { bookToken, findShelfBook, shelfAuthor } from "./shelfFind";
import "./shelf.css";

const meta = (b: { series?: string; pages?: string }) => [b.series, b.pages].filter(Boolean).join(" · ");

/** One book's own page: the cover, the price, the buttons, then what the author chose to show. The owner picks the look and the parts on the books section. */
export function ShelfBookPage({ site, slug }: { site: PublishedSite; slug: string }): ReactNode {
  const hit = findShelfBook(site, slug);
  if (!hit) return null;
  const { book: b, index, section } = hit;
  const c = section.content;
  const style = ["side", "above", "dark"].includes(text(c, "pageStyle")) ? text(c, "pageStyle") : "side";
  const on = (key: string) => isOn(section, key);

  const read = safeUrl(b.readUrl);
  const buy = safeUrl(b.buyUrl);
  const pdf = safeUrl(b.pdfUrl);
  const free = isFree(b);
  const primary = free ? pdf : buy;
  const token = bookToken(b.readUrl, b.buyUrl);
  const author = on("bpauthor") ? shelfAuthor(site) : null;
  const others = hit.list.map((x, i) => ({ x, i, s: hit.slugs[i] })).filter((o) => o.i !== index && (o.x.title ?? "").trim() !== "").slice(0, 4);
  const showMore = on("bpmore") && others.length > 0;
  const bar = on("bpbar") && primary;
  const books = pageHref(site, "books", "#books");
  const title = b.title ?? "this book";

  return (
    <OfferScope buyUrl={b.buyUrl} readUrl={b.readUrl}>
      <div className={`sh-bp sh-bp-${style}${bar ? " sh-has-bar" : ""}`}>
        <nav className="sh-crumb" aria-label="Breadcrumb">
          <a href={books}>Books</a>
          <span aria-hidden="true">/</span>
          <span>{title}</span>
        </nav>

        <div className="sh-bp-top">
          <div className="sh-bp-cover">
            <Cover b={b} i={index} />
            <OfferTag typed={b.badge} />
          </div>
          <div className="sh-bp-info">
            {meta(b) && <div className="sh-bp-meta">{meta(b)}</div>}
            <h1 className="hr-h sh-bp-h">{title}</h1>
            <div className="sh-bp-rating"><ShelfRating buyUrl={b.buyUrl} readUrl={b.readUrl} /></div>
            <div className="sh-price sh-bp-price"><OfferPrice price={b.price} oldPrice={b.oldPrice} free={free} /></div>
            <OfferNote />
            {(b.text ?? "").trim() && <p className="sh-bp-text">{b.text}</p>}
            <Actions b={b} slug={hit.slug} look={on("lookinside")} />
            {(primary || read) && (
              <div className="sh-bp-facts">
                {primary && <div>{free ? "PDF" : "Instant"}<span>{free ? "Free download" : "Right after paying"}</span></div>}
                {!free && buy && <div>Secure<span>Pay with Paystack</span></div>}
                {read && <div>Read online<span>On any phone</span></div>}
              </div>
            )}
          </div>
        </div>

        {token && (on("bpreviews") || on("bpcontents") || on("bpfirst")) && (
          <BookExtras token={token} parts={{ reviews: on("bpreviews"), contents: on("bpcontents"), first: on("bpfirst") }} keepHref={read} keepLabel={free ? "Keep reading" : "Read the free sample"} />
        )}

        {author && (
          <section className="sh-bp-sec" aria-label="About the author">
            <h2>About the author</h2>
            <div className="sh-bp-auth">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {author.photo && <img src={author.photo} alt="" />}
              <div>
                <b>{author.name}</b>
                <p>{author.text}</p>
                <a href={pageHref(site, "about", "#about")}>More about the author</a>
              </div>
            </div>
          </section>
        )}

        {showMore && (
          <section className="sh-bp-sec" aria-label="More books">
            <h2>More books</h2>
            <div className="sh-books">
              {others.map((o) => (
                <a key={o.s} href={`/book/${o.s}`} className="sh-link" aria-label={`Open ${o.x.title}`}>
                  <div className="sh-tile"><Cover b={o.x} i={o.i} /></div>
                  <div className="sh-title">{o.x.title}</div>
                  <div className="sh-price"><span>{isFree(o.x) ? "Free" : o.x.price}</span></div>
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
      {bar && <BuyBar title={title} buy={primary as string} label={free ? "Download PDF" : "Buy"} price={b.price} oldPrice={b.oldPrice} free={free} />}
    </OfferScope>
  );
}
