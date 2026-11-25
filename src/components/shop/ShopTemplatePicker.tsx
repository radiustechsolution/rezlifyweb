"use client";

import type { SiteContent, SiteOptions } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { isShopTemplate, SHOP_TEMPLATES, type ShopTemplate } from "./templates";

/** Builder: the store templates (built from scratch), and the older store looks as a way back. */
export function ShopTemplatePicker({ draft, options, onPick }: { draft: SiteContent; options: SiteOptions; onPick: (t: ShopTemplate | null) => void }) {
  const list = (options.templates ?? (Object.keys(SHOP_TEMPLATES) as ShopTemplate[])).filter(isShopTemplate);
  const current = isShopTemplate(draft.template) ? draft.template : null;
  if (!list.length) return null;
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">Store template</span>
      <div className="grid gap-2">
        {list.map((t) => {
          const spec = SHOP_TEMPLATES[t];
          const p = spec.palette;
          const on = current === t;
          return (
            <button key={t} type="button" onClick={() => !on && onPick(t)} className={cn("flex items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
              <span aria-hidden className="flex h-14 w-20 shrink-0 gap-1 overflow-hidden rounded-lg p-1.5 ring-1 ring-line" style={{ background: p.bg }}>
                <span className="w-1/2 rounded-[2px]" style={{ background: "linear-gradient(160deg,#D8CBB9,#B9A48D)" }} />
                <span className="flex flex-1 flex-col justify-center gap-1">
                  <span className="h-1.5 w-full rounded-[1px]" style={{ background: p.ink }} />
                  <span className="h-1.5 w-3/4 rounded-[1px]" style={{ background: p.ink }} />
                  <span className="mt-1 h-2 w-2/3 rounded-[1px] border" style={{ borderColor: p.ink }} />
                </span>
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-bold">
                  {spec.title}
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-brand-700">New</span>
                </span>
                <span className="block text-xs text-muted">{spec.text}</span>
                <span className="mt-0.5 block text-[11px] text-muted/80">Good for: {spec.bestFor}</span>
              </span>
            </button>
          );
        })}
        <button type="button" onClick={() => current && onPick(null)} className={cn("rounded-xl border px-3 py-2.5 text-left text-sm", current === null ? "border-ink bg-sand font-bold" : "border-line text-muted hover:border-ink/30")}>
          Classic store looks
          <span className="block text-xs font-normal text-muted">Boutique, Mega store or Minimal, as before.</span>
        </button>
      </div>
    </div>
  );
}
