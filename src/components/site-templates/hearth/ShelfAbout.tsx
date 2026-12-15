import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { items, pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { Cover } from "./Books";
import { buyLink, isFree, shelfBooks } from "./ShelfParts";
import "./shelf.css";

/** A photo, or a plain gray place for it. */
function Photo({ src, round }: { src: string | null; round?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={round ? "sh-av" : "sh-ab-photo"} /> : <div className={`${round ? "sh-av" : "sh-ab-photo"} sh-photo-empty`}>Photo</div>;
}

/** Shelf's About, in two looks: a centred card with a round photo and a few numbers, or a large photo beside the words and the latest book. */
export function ShelfAbout({ c, site, look }: { c: Record<string, unknown>; site: PublishedSite; look: "card" | "book" }): ReactNode {
  const photo = safeUrl(c.photo);
  const eyebrow = text(c, "eyebrow", "About the author");
  const title = text(c, "title", "Hello, I am the author.");
  const body = text(c, "text").trim();
  const button = text(c, "buttonLabel").trim();
  const more = <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="More about me" fallbackHref={pageHref(site, "about", "#about")} className="hr-btn" filled={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} arrow={false} />;

  if (look === "card") {
    const rows = items<{ label?: string; value?: string }>(c).filter((r) => (r.label ?? "").trim() || (r.value ?? "").trim());
    return (
      <div className="sh-ab-card an-rv">
        <Photo src={photo} round />
        <p className="sh-ab-eye"><Words c={c} k="eyebrow" fallback={eyebrow} /></p>
        <h2 className="sh-ab-title"><Words c={c} k="title" fallback={title} /></h2>
        {body && <p className="sh-ab-text"><Words c={c} k="text" /></p>}
        {button && more}
        {rows.length > 0 && (
          <ul className="sh-ab-nums">
            {rows.map((r, i) => (
              <li key={i}>
                <b>{r.label}</b>
                {r.value && <span>{r.value}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const book = shelfBooks(site)[0] ?? null;
  const buy = buyLink(book, pageHref(site, "books", "#books"));
  return (
    <div className="sh-ab-book an-rv">
      <Photo src={photo} />
      <div className="sh-ab-side">
        <p className="sh-ab-eye"><Words c={c} k="eyebrow" fallback={eyebrow} /></p>
        <h2 className="sh-ab-title"><Words c={c} k="title" fallback={title} /></h2>
        {body && <p className="sh-ab-text"><Words c={c} k="text" /></p>}
        {book && (
          <div className="sh-ab-latest">
            <Cover b={book} i={0} className="sh-ab-cover" />
            <div className="sh-ab-info">
              <span>Latest book</span>
              <b>{book.title}</b>
            </div>
            <a href={buy} className="hr-btn hr-btn-fill" {...(buy.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{isFree(book) ? "Read" : "Buy"}</a>
          </div>
        )}
        {button && <div className="sh-ab-more">{more}</div>}
      </div>
    </div>
  );
}
