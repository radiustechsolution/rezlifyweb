"use client";

import { useState } from "react";
import { saveProductSizes, type SiteProduct } from "@/lib/site-products";
import { cn } from "@/lib/utils";

const CLOTHES = ["S", "M", "L", "XL", "XXL"];
const SHOES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"];
const chip = "h-9 min-w-11 rounded-full border px-3 text-[13px] font-semibold disabled:opacity-50";
const off = "border-line-strong bg-card hover:border-ink/40";
const on = "border-ink bg-ink text-card";

type Row = { label: string; stock: string };

/** The sizes a product comes in, and how many of each. Websites and the marketplace share these numbers. */
export function SizeStock({ product, busy, run, onChange, base }: { base?: string; product: SiteProduct; busy: boolean; run: (c: () => Promise<void>, done?: string) => Promise<boolean>; onChange: (p: SiteProduct) => void }) {
  const [rows, setRows] = useState<Row[]>(() => fromProduct(product));
  const [shoes, setShoes] = useState(() => fromProduct(product).some((r) => SHOES.includes(r.label)));
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState("");
  const [problem, setProblem] = useState("");

  // Sizes sit beside colours or other options only on older products: those are left as they are.
  const mixed = product.options.length > 1 || (product.options.length === 1 && product.options[0].kind !== "size");
  if (mixed) return null;

  const has = (label: string) => rows.some((r) => r.label.toLowerCase() === label.toLowerCase());
  const toggle = (label: string) => {
    setProblem("");
    setRows((cur) => (has(label) ? cur.filter((r) => r.label !== label) : ordered([...cur, { label, stock: "" }])));
  };
  const addOwn = () => {
    const label = own.trim();
    if (!label) return setAdding(false);
    if (!has(label)) setRows((cur) => [...cur, { label, stock: "" }]);
    setOwn("");
    setAdding(false);
  };
  const total = rows.reduce((sum, r) => sum + (Number(r.stock) || 0), 0);
  const changed = JSON.stringify(rows) !== JSON.stringify(fromProduct(product));
  const chips = [...CLOTHES, ...(shoes ? SHOES : [])];

  function save() {
    if (rows.length > 20) return setProblem("Keep it to 20 sizes.");
    if (rows.some((r) => !/^\d{1,4}$/.test(r.stock))) return setProblem("Say how many you have of each size. Put 0 if it is finished.");
    setProblem("");
    void run(async () => onChange(await saveProductSizes(product.id, rows.map((r) => ({ label: r.label, stock: Number(r.stock) })), base)), rows.length ? "Sizes saved." : "Sizes removed.");
  }

  return (
    <section aria-label="Sizes" className="space-y-3 rounded-[14px] border border-line p-3.5">
      <div>
        <p className="m-0 text-[14px] font-extrabold">Sizes</p>
        <p className="m-0 mt-0.5 text-[12.5px] text-muted">For clothes, shoes and anything sold in sizes. Leave empty if it has none.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((label) => (
          <button key={label} type="button" disabled={busy} aria-pressed={has(label)} onClick={() => toggle(label)} className={cn(chip, has(label) ? on : off)}>
            {label}
          </button>
        ))}
        {!shoes && (
          <button type="button" disabled={busy} onClick={() => setShoes(true)} className={cn(chip, off)}>
            Shoe sizes
          </button>
        )}
        {!adding && (
          <button type="button" disabled={busy} onClick={() => setAdding(true)} className={cn(chip, "border-dashed border-line-strong text-muted hover:text-ink")}>
            + Your own
          </button>
        )}
      </div>
      {adding && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={own}
            maxLength={12}
            aria-label="Your own size"
            placeholder="Like Free size or 6-12m"
            onChange={(e) => setOwn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addOwn();
              }
            }}
            className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-base outline-none focus:border-ink sm:text-sm"
          />
          <button type="button" onClick={addOwn} className="h-10 rounded-[10px] border border-line-strong px-4 text-[13px] font-semibold hover:bg-paper">
            Add
          </button>
        </div>
      )}
      {rows.length > 0 && (
        <>
          <ul className="m-0 list-none space-y-1.5 p-0">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center gap-2.5">
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">Size {row.label}</span>
                <input
                  inputMode="numeric"
                  aria-label={`How many in size ${row.label}`}
                  placeholder="How many"
                  value={row.stock}
                  disabled={busy}
                  onChange={(e) => setRows((cur) => cur.map((r) => (r.label === row.label ? { ...r, stock: e.target.value.replace(/\D/g, "").slice(0, 4) } : r)))}
                  className="h-10 w-28 rounded-[10px] border border-line-strong bg-card px-3 text-right text-base outline-none focus:border-ink sm:text-sm"
                />
                <button type="button" disabled={busy} aria-label={`Remove size ${row.label}`} onClick={() => toggle(row.label)} className="flex size-9 items-center justify-center rounded-[10px] text-[18px] text-muted hover:bg-paper hover:text-ink">
                  ×
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[12.5px] text-muted">
            <b className="text-ink">{total} in stock altogether.</b> Your websites and the marketplace use these same numbers.
          </p>
        </>
      )}
      {problem && <p className="m-0 text-[13px] font-semibold text-red-600">{problem}</p>}
      {changed && (
        <button type="button" disabled={busy} onClick={save} className="h-10 rounded-[10px] bg-ink px-4 text-[13px] font-bold text-white hover:bg-ink-3 disabled:opacity-60">
          Save sizes
        </button>
      )}
    </section>
  );
}

/** S to XXL, then shoe numbers, then the owner's own words in the order they were added. */
function ordered(rows: Row[]): Row[] {
  const rank = (label: string) => {
    const i = [...CLOTHES, ...SHOES].indexOf(label);
    return i === -1 ? 99 : i;
  };
  return [...rows].sort((a, b) => rank(a.label) - rank(b.label));
}

function fromProduct(product: SiteProduct): Row[] {
  const option = product.options[0];
  if (!option || option.kind !== "size") return [];
  return option.values.map((value) => {
    const variant = product.variants?.find((v) => v.valueIds.length === 1 && v.valueIds[0] === value.id);
    return { label: value.label, stock: variant?.stock != null ? String(Math.floor(variant.stock)) : "" };
  });
}
