"use client";

import { useEffect, useState } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { ProductCard } from "../anchor/Product";
import { useCategory } from "./category";
import { ProductGrid } from "./ProductGrid";

/** The parts of the newer looks that change while a visitor is on the page. */

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;

/** One product large with four beside it. A visitor who picked a category gets the plain grid with all of it. */
export function FeatureProducts({ site, products, total, urlFilters }: { site: PublishedSite; products: PublishedProduct[]; total?: number; urlFilters: boolean }) {
  const { category } = useCategory(urlFilters);
  if (category) return <ProductGrid site={site} products={products} urlFilters={urlFilters} total={total} />;
  const shown = products.slice(0, 5);
  return (
    <div className={cn("anx-feature", shown.length > 3 && "anx-full")}>
      {shown.map((p) => (
        <div key={p.id}>
          <ProductCard site={site} product={p} />
        </div>
      ))}
    </div>
  );
}

export type Dish = { name: string; text: string; price: string; photo: string; order: { label: string; href: string } | null };

/** The menu one group at a time. With no groups, or only one, it is a plain list. */
export function MenuTabs({ sets }: { sets: { group: string; dishes: Dish[] }[] }) {
  const [at, setAt] = useState(0);
  const set = sets[Math.min(at, sets.length - 1)];
  return (
    <div className="mx-auto max-w-[760px]">
      {sets.length > 1 && (
        <div className="mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Parts of the menu">
          {sets.map((s, i) => (
            <button key={i} type="button" aria-pressed={s === set} onClick={() => setAt(i)} className="anx-tab anx-btn min-h-11 cursor-pointer px-5 text-[14px] font-bold md:px-6 md:text-[15px]">
              {s.group || "More"}
            </button>
          ))}
        </div>
      )}
      <ul className="anx-card m-0 list-none px-4 py-2 md:px-7">
        {set.dishes.map((d, i) => (
          <li key={i} className="anx-dishline flex items-start justify-between gap-4 py-4">
            <div className="min-w-0">
              <h4 className="an-big m-0 text-[17px] leading-tight md:text-[19px]">{d.name}</h4>
              {d.text && <p className="m-0 mt-1 text-[14px] leading-[1.5]" style={muted}>{d.text}</p>}
              {d.order && <a href={d.order.href} className="anx-btn mt-2 inline-flex min-h-10 items-center px-4 text-[13px] font-bold no-underline" style={accentBg}>{d.order.label}</a>}
            </div>
            {d.price && <strong className="shrink-0 text-[16px] md:text-[17px]" style={act}>{d.price}</strong>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Days, hours and minutes left. It shows nothing once the time has come. */
export function Ticking({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);
  const left = now === null ? 0 : new Date(to).getTime() - now;
  if (!(left > 0)) return null;
  const minutes = Math.floor(left / 60000);
  const parts: [number, string][] = [[Math.floor(minutes / 1440), "Days"], [Math.floor(minutes / 60) % 24, "Hours"], [minutes % 60, "Minutes"]];
  return (
    <div className="su-count">
      {parts.map(([n, word]) => (
        <div key={word}>
          <strong>{n}</strong>
          <span>{word}</span>
        </div>
      ))}
    </div>
  );
}
