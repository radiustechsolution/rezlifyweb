import type { CSSProperties } from "react";
import Image from "next/image";
import { safeUrl } from "../anchor/helpers";
import { Words } from "./Words";
import { ShareButton, Spotlight } from "./Share";
import { slugsOf } from "./slugs";
import { ShelfRating } from "./ShelfRating";

export type Book = { title?: string; series?: string; text?: string; photo?: string; price?: string; pages?: string; readUrl?: string; pdfUrl?: string; buyUrl?: string; oldPrice?: string; badge?: string };

/** A book with no price, or the word Free, is free. */
const isFree = (b: Book) => {
  const p = (b.price ?? "").trim().toLowerCase();
  return p === "" || p === "free" || p === "0";
};

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** cv1-optimised: covers from our own storage go through the image optimiser, so a phone gets a small file, not the full print size. */
const OWN_HOSTS = ["api.rezlify.com", "cdn.rezlify.com"];
function optimisable(src: string): boolean {
  try {
    const u = new URL(src);
    if (u.protocol !== "https:") return false;
    return OWN_HOSTS.includes(u.hostname) && (u.hostname !== "api.rezlify.com" || u.pathname.startsWith("/storage/"));
  } catch {
    return false;
  }
}

/** The cover: the owner's picture, or a plain cover made from the book's title in the design's colours. */
export function Cover({ b, i, className }: { b: Book; i: number; className?: string }) {
  const src = safeUrl(b.photo);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    if (optimisable(src)) {
      return <div className={`hr-cover ${className ?? ""}`}><Image src={src} alt={b.title ?? "Book cover"} fill sizes="(min-width: 860px) 260px, 45vw" quality={70} /></div>;
    }
    return <div className={`hr-cover ${className ?? ""}`}><img src={src} alt={b.title ?? "Book cover"} loading="lazy" /></div>;
  }
  const tilt: CSSProperties = { filter: `hue-rotate(${(i % 4) * 7}deg) saturate(.85)` };
  return (
    <div className={`hr-cover ${className ?? ""}`} role="img" aria-label={b.title ?? "Book cover"}>
      <span className="hr-cover-bg" style={tilt} />
      <span className="hr-cover-spine" />
      <span className="hr-cover-text">
        {b.series && <span className="hr-cover-series">{b.series}</span>}
        <span className="hr-cover-title">{b.title}</span>
      </span>
    </div>
  );
}

/** What the book costs, and the buttons that fit it: free books download and read, priced ones are bought. */
function Actions({ b, slug }: { b: Book; slug: string }) {
  const read = safeUrl(b.readUrl);
  const pdf = safeUrl(b.pdfUrl);
  const buy = safeUrl(b.buyUrl);
  const free = isFree(b);
  const primary = free ? (pdf ? { href: pdf, label: "Download PDF" } : null) : buy ? { href: buy, label: "Buy" } : null;
  const secondary = read ? { href: read, label: free ? "Read online" : "Read a sample" } : null;
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-2">
      {primary && <a href={primary.href} {...ext} className="hr-btn hr-btn-fill">{primary.label}</a>}
      {secondary && <a href={secondary.href} {...ext} className="hr-btn">{secondary.label}</a>}
      <ShareButton param="book" prefix="book" slug={slug} title={b.title ?? "this book"} />
    </div>
  );
}

const Tag = ({ b }: { b: Book }) => (
  <>
    <span className="text-[13px] font-bold" style={{ color: isFree(b) ? "var(--hr-acc)" : "inherit" }}>{isFree(b) ? "Free" : b.price}</span>
    <ShelfRating buyUrl={b.buyUrl} readUrl={b.readUrl} />
  </>
);

const meta = (b: Book) => [b.series, b.pages].filter(Boolean).join(" · ");

/** The books made from the church's messages: a shelf of covers, one large book with the rest beside it, or a list. */
export function Books({ list, layout = "shelf" }: { list: Book[]; layout?: string }) {
  if (list.length === 0) return null;
  const slugs = slugsOf(list.map((b) => b.title), "book");

  if (layout === "list") {
    return (
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        <Spotlight param="book" prefix="book" slugs={slugs} />
        {list.map((b, i) => (
          <li key={i} id={`book-${slugs[i]}`} className="hr-card an-rv flex flex-wrap items-center gap-5 p-4">
            <Cover b={b} i={i} className="hr-cover-s" />
            <div className="min-w-0 flex-[1_1_240px]">
              <div className="text-[19px] font-bold leading-tight"><Words c={b} k="title" /></div>
              <div className="mt-1 text-[13px]" style={{ color: "var(--an-mu)" }}>{meta(b)}</div>
              {b.text && <p className="mb-0 mt-2 text-[15px] leading-[1.55]" style={{ color: "var(--an-mu)" }}><Words c={b} k="text" /></p>}
            </div>
            <div className="flex-none"><Tag b={b} /><Actions b={b} slug={slugs[i]} /></div>
          </li>
        ))}
      </ul>
    );
  }

  if (layout === "featured") {
    const [first, ...rest] = list;
    return (
      <div>
        <Spotlight param="book" prefix="book" slugs={slugs} />
        <div id={`book-${slugs[0]}`} className="hr-card an-rv flex flex-wrap items-center gap-8 p-6 md:p-10">
          <Cover b={first} i={0} className="hr-cover-l" />
          <div className="min-w-0 flex-[1_1_320px]">
            <div className="text-sm font-bold" style={{ color: "var(--hr-acc)" }}>{meta(first) || "New book"}</div>
            <div className="hr-h mt-2 text-[28px] md:text-[34px]"><Words c={first} k="title" /></div>
            {first.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}><Words c={first} k="text" /></p>}
            <div className="mt-4"><Tag b={first} /></div>
            <Actions b={first} slug={slugs[0]} />
          </div>
        </div>
        {rest.length > 0 && (
          <div className="mt-7 grid grid-cols-2 gap-6 md:grid-cols-4">
            {rest.slice(0, 4).map((b, i) => (
              <div key={i} id={`book-${slugs[i + 1]}`} className="an-rv">
                <Cover b={b} i={i + 1} />
                <div className="mt-3 text-[16px] font-bold leading-tight"><Words c={b} k="title" /></div>
                <div className="mt-0.5 text-[12.5px]" style={{ color: "var(--an-mu)" }}>{meta(b)}</div>
                <div className="mt-1"><Tag b={b} /></div>
                <Actions b={b} slug={slugs[i + 1]} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-4">
      <Spotlight param="book" prefix="book" slugs={slugs} />
      {list.map((b, i) => (
        <div key={i} id={`book-${slugs[i]}`} className="an-rv">
          <Cover b={b} i={i} />
          <div className="mt-3.5 text-[17px] font-bold leading-tight"><Words c={b} k="title" /></div>
          <div className="mt-0.5 text-[13px]" style={{ color: "var(--an-mu)" }}>{meta(b)}</div>
          <div className="mt-1.5"><Tag b={b} /></div>
          <Actions b={b} slug={slugs[i]} />
        </div>
      ))}
    </div>
  );
}
