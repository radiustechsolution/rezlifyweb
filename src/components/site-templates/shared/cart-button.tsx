"use client";

import { useState } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { useBasket } from "../anchor/Basket";

const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

function CartIcon({ done }: { done?: boolean }) {
  return done ? (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9.5" cy="20" r="1.3" />
      <circle cx="17.5" cy="20" r="1.3" />
      <path d="M2.5 3.5h2.6l2.1 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.3 8H6" />
    </svg>
  );
}

/**
 * The round cart button on a product card. One tap adds it when nothing needs choosing; when a size, colour or
 * options need choosing, or the basket is not on (the editor preview), it opens the product instead.
 */
export function CartButton({ site, product, href, className }: { site: PublishedSite; product: PublishedProduct; href: string; className?: string }) {
  const ctx = useBasket();
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const base = cn("flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-transparent no-underline transition-transform active:scale-95 disabled:opacity-60", className);

  if (!product.inStock) return <span role="img" aria-label="Sold out" title="Sold out" className={cn(base, "cursor-default border-solid opacity-50")} style={lineBorder}><CartIcon /></span>;

  const asks = product.options.length > 0 || (product.choiceGroups?.length ?? 0) > 0;
  if (asks || !ctx?.enabled || site.basePath) {
    const label = asks ? `Choose options for ${product.name}` : `View ${product.name}`;
    return <a href={href} aria-label={label} title={asks ? "Choose options" : "View"} className={base} style={accentBg}><CartIcon /></a>;
  }

  async function add() {
    if (!ctx) return;
    setState("busy");
    try {
      const ok = await ctx.add(product.id, null, product.minQuantity);
      setState(ok === false ? "failed" : "done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 1600);
  }

  return (
    <button type="button" onClick={add} disabled={state === "busy"} aria-label={`Add ${product.name} to basket`} title={state === "failed" ? "Try again" : "Add to basket"} className={base} style={accentBg}>
      <CartIcon done={state === "done"} />
    </button>
  );
}
