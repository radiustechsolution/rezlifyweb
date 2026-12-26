import type { PublishedSite } from "@/lib/server/sites";
import { items, safeUrl } from "../anchor/helpers";
import { Icon } from "../shared/icons";
import type { Book } from "./Books";
import "./shelf.css";

/** The shelf: the first list of books on the site, in the page order. The hero and the find-your-next-book block draw from it, so the owner keeps one list. */
export function shelfBooks(site: PublishedSite): Book[] {
  for (const page of site.pages) {
    const shelf = page.sections.find((s) => s.type === "books");
    const list = shelf ? items<Book>(shelf.content).filter((b) => (b.title ?? "").trim() !== "") : [];
    if (list.length) return list;
  }
  return [];
}

export const isFree = (b: Book) => ["", "free", "0"].includes((b.price ?? "").trim().toLowerCase());

/** The link that buys a book, or downloads it when it is free, or else opens the books page. */
export function buyLink(b: Book | null | undefined, fallback: string): string {
  if (!b) return fallback;
  return (isFree(b) ? safeUrl(b.pdfUrl) : safeUrl(b.buyUrl)) || safeUrl(b.readUrl) || fallback;
}

const iconFor = (label: string) =>
  /secure|pay|safe/i.test(label) ? "shield" : /download|instant|pdf|fast/i.test(label) ? "bolt" : /sample|\bread(s|ing)?\b|preview|free/i.test(label) ? "book" : /discount|code|save|offer|bundle/i.test(label) ? "gift" : "check";

/** A strip of short promises under the opening: what it costs to start, how you pay, what you get. */
export function TrustStrip({ rows, look = "trust" }: { rows: { label?: string; value?: string }[]; look?: string }) {
  const list = rows.filter((r) => (r.label ?? "").trim() || (r.value ?? "").trim());
  if (!list.length) return null;
  if (look === "numbers") {
    return (
      <ul className="sh-nums an-rv">
        {list.map((r, i) => (
          <li key={i}>
            <b>{r.label}</b>
            {r.value && <span>{r.value}</span>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={`sh-trust an-rv${look === "cards" ? " sh-trust-cards" : ""}`}>
      {list.map((r, i) => (
        <li key={i} className="sh-ti">
          <Icon name={iconFor(`${r.label ?? ""} ${r.value ?? ""}`)} size={22} />
          <span>
            <b>{r.label}</b>
            {r.value && <span>{r.value}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
