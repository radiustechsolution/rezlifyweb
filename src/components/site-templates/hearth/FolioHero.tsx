import type { ReactNode } from "react";
import type { PublishedPage, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { items, pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { Cover, type Book } from "./Books";
import "./folio.css";

/** The book the hero shows is the first one on the shelf of the same page, so the owner keeps one list of books. */
function latestBook(page?: PublishedPage): Book | null {
  const shelf = page?.sections.find((s) => s.type === "books");
  const list = shelf ? items<Book>(shelf.content) : [];
  return list.find((b) => (b.title ?? "").trim() !== "") ?? null;
}

const isFree = (b: Book) => ["", "free", "0"].includes((b.price ?? "").trim().toLowerCase());

/** Honest facts about the book, from what the owner entered. Nothing is made up. */
function bookFacts(b: Book | null): string[] {
  if (!b) return [];
  const out: string[] = [];
  if (b.price && b.price.trim()) out.push(isFree(b) ? "Free" : b.price.trim());
  if (b.pages && b.pages.trim()) out.push(b.pages.trim());
  if (safeUrl(b.readUrl)) out.push("Read online");
  return out;
}

function Buttons({ c, site, book }: { c: Record<string, unknown>; site: PublishedSite; book: Book | null }) {
  const books = pageHref(site, "books", "#books");
  const buy = (book && (isFree(book) ? safeUrl(book.pdfUrl) : safeUrl(book.buyUrl))) || safeUrl(book?.readUrl) || books;
  const read = safeUrl(book?.readUrl) || books;
  return (
    <div className="fo-buttons">
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Buy the book" fallbackHref={buy} className="hr-btn" filled={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} arrow={false} />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Read a free sample" fallbackHref={read} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />
    </div>
  );
}

function Name({ c, fallback }: { c: Record<string, unknown>; fallback: string }) {
  const end = text(c, "headlineEnd").trim();
  return (
    <h1 className="fo-name">
      <Words c={c} k="headlineStart" fallback={fallback} />
      {end && <> <Words c={c} k="headlineEnd" /></>}
    </h1>
  );
}

const Facts = ({ list }: { list: string[] }) => (list.length ? <ul className="fo-facts">{list.map((f) => <li key={f}>{f}</li>)}</ul> : null);

/** Folio's four ways to open the page: book first, a shelf, one book sold like a launch, and editorial. */
export function FolioHero({ section, site, page }: { section: PublishedSection; site: PublishedSite; page?: PublishedPage }): ReactNode {
  const c = section.content;
  const book = latestBook(page);
  const eyebrow = text(c, "eyebrow").trim();
  const v = section.variant;
  const intro = text(c, "intro").trim();

  if (v === "shelf") {
    const shelf = (page?.sections.find((s) => s.type === "books") ? items<Book>(page!.sections.find((s) => s.type === "books")!.content) : []).filter((b) => (b.title ?? "").trim()).slice(0, 4);
    const books = pageHref(site, "books", "#books");
    return (
      <section id="top" className="fo-hero fo-shelf">
        <div className="an-wrap">
          <div className="fo-center">
            {eyebrow && <p className="fo-eyebrow">{eyebrow}</p>}
            <Name c={c} fallback="Your name" />
            {intro && <p className="fo-intro"><Words c={c} k="intro" /></p>}
            <Buttons c={c} site={site} book={book} />
          </div>
          {shelf.length > 0 && (
            <ul className="fo-row">
              {shelf.map((b, i) => (
                <li key={i}>
                  <a href={(isFree(b) ? safeUrl(b.pdfUrl) : safeUrl(b.buyUrl)) || safeUrl(b.readUrl) || books} className="fo-rowlink">
                    <Cover b={b} i={i} />
                    <span className="fo-rowtitle">{b.title}</span>
                    <span className="fo-rowprice">{isFree(b) ? "Free" : b.price}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  if (v === "launch") {
    return (
      <section id="top" className="fo-hero fo-launch">
        <div className="an-wrap fo-grid">
          <div className="fo-bookwrap">{book ? <Cover b={book} i={0} className="fo-xl" /> : <div className="fo-empty">Add a book to your shelf and it shows here.</div>}</div>
          <div className="fo-copy">
            <p className="fo-eyebrow">{eyebrow || "New book"}</p>
            <h1 className="fo-name fo-title">{book?.title || text(c, "headlineStart", "Your book")}</h1>
            <p className="fo-by">by <Words c={c} k="headlineStart" fallback="Your name" /></p>
            {(book?.text || intro) && <p className="fo-intro">{book?.text || <Words c={c} k="intro" />}</p>}
            <Facts list={bookFacts(book)} />
            <Buttons c={c} site={site} book={book} />
          </div>
        </div>
      </section>
    );
  }

  if (v === "editorial") {
    const shelf = page?.sections.find((s) => s.type === "books");
    const list = (shelf ? items<Book>(shelf.content) : []).filter((b) => (b.title ?? "").trim()).slice(0, 5);
    const photo = safeUrl(c.photo);
    const video = safeUrl(c.videoUrl);
    const books = pageHref(site, "books", "#books");
    return (
      <section id="top" className="fo-hero fo-editorial">
        <div className="an-wrap">
          <div className="fo-grid fo-ed">
            <div className="fo-copy">
              <p className="fo-eyebrow">{eyebrow || "Welcome"}</p>
              <Name c={c} fallback="Your name" />
              {intro && <p className="fo-intro"><Words c={c} k="intro" /></p>}
              <Buttons c={c} site={site} book={book} />
            </div>
            {(photo || video) && (
              <div className="fo-figure">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" />
                ) : (
                  <div className="hr-pic fo-photo"><span>Photo</span></div>
                )}
                {video && <a href={video} target="_blank" rel="noopener noreferrer" className="fo-watch">{text(c, "videoLabel", "Watch the welcome")}</a>}
              </div>
            )}
          </div>
          {list.length > 0 && (
            <ol className="fo-list">
              {list.map((b, i) => (
                <li key={i}>
                  <a href={(isFree(b) ? safeUrl(b.pdfUrl) : safeUrl(b.buyUrl)) || safeUrl(b.readUrl) || books}>
                    <span className="fo-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="fo-ltitle">{b.title}{b.series ? <small>{b.series}</small> : null}</span>
                    <span className="fo-lprice">{isFree(b) ? "Free" : b.price}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    );
  }

  // book: the name large, with the latest book overlapping the bottom of the band
  return (
    <section id="top" className="fo-hero fo-book">
      <div className="an-wrap fo-grid">
        <div className="fo-copy">
          {eyebrow && <p className="fo-eyebrow">{eyebrow}</p>}
          <Name c={c} fallback="Your name" />
          {intro && <p className="fo-intro"><Words c={c} k="intro" /></p>}
          <Buttons c={c} site={site} book={book} />
          <Facts list={bookFacts(book)} />
        </div>
        <div className="fo-bookwrap">{book ? <Cover b={book} i={0} className="fo-xl" /> : <div className="fo-empty">Add a book to your shelf and it shows here.</div>}</div>
      </div>
    </section>
  );
}
