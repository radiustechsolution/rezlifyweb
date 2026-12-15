import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { pageHref, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { Words } from "./Words";
import { Cover } from "./Books";
import { shelfBooks } from "./ShelfParts";
import "./shelf.css";

/** A card for a bundle or an offer: a few words and a button, with the first covers beside them. */
export function ShelfBundle({ c, site }: { c: Record<string, unknown>; site: PublishedSite }): ReactNode {
  const covers = shelfBooks(site).slice(0, 3);
  return (
    <div className="sh-bundle an-rv">
      <div>
        {text(c, "eyebrow").trim() && <p className="sh-bundle-eyebrow"><Words c={c} k="eyebrow" /></p>}
        <h2 className="sh-bundle-title"><Words c={c} k="title" fallback="All the books, one price" /></h2>
        {text(c, "text").trim() && <p className="sh-bundle-text"><Words c={c} k="text" /></p>}
        {text(c, "buttonLabel").trim() && (
          <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="See the books" fallbackHref={pageHref(site, "books", "#books")} className="hr-btn" filled={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} arrow={false} />
        )}
      </div>
      {covers.length > 0 && (
        <div className="sh-minis" aria-hidden="true">
          {covers.map((b, i) => <Cover key={i} b={b} i={i} />)}
        </div>
      )}
    </div>
  );
}

/** The email signup as a band of the brand colour, with the words on one side and the form on the other. */
export function ShelfBand({ c, title, children }: { c: Record<string, unknown>; title: string; children: ReactNode }): ReactNode {
  return (
    <div className="sh-band an-rv">
      <div>
        <h2 className="hr-h m-0 text-[clamp(26px,3.6vw,36px)]">{title}</h2>
        {text(c, "intro").trim() && <p className="sh-band-intro"><Words c={c} k="intro" /></p>}
      </div>
      <div>{children}</div>
    </div>
  );
}
