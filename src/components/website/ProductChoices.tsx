"use client";

import { useEffect, useState } from "react";
import { fetchProducts, saveProductChoices, type ChoiceGroupInput, type SiteProduct } from "@/lib/site-products";
import { cn } from "@/lib/utils";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

type Row = { id?: number; name: string; price: string; available: boolean; preset: boolean };
type Group = { id?: number; name: string; required: boolean; multiple: boolean; max: string; choices: Row[] };

const START: Record<string, string[]> = {
  Protein: ["Chicken", "Beef", "Fish"],
  Size: ["Small", "Medium", "Large"],
  Extras: ["Plantain", "Egg"],
  "Spice level": ["Mild", "Medium", "Hot"],
};

const toRows = (p: SiteProduct, keepIds: boolean): Group[] =>
  (p.choiceGroups ?? []).map((g) => ({
    id: keepIds ? g.id : undefined,
    name: g.name,
    required: g.required,
    multiple: g.multiple,
    max: g.multiple && g.max ? String(g.max) : "",
    choices: g.choices.map((c) => ({ id: keepIds ? c.id : undefined, name: c.name, price: c.priceDelta ? String(Math.round(c.priceDelta / 100)) : "", available: c.available, preset: c.default })),
  }));

/** What customers pick on one item: groups like Protein or Extras, each choice with the price it adds or takes off. */
export function ProductChoices({ product, busy, run, onChange, base }: { base?: string; product: SiteProduct; busy: boolean; run: (c: () => Promise<void>, done?: string) => Promise<boolean>; onChange: (p: SiteProduct) => void }) {
  const [groups, setGroups] = useState<Group[]>(() => toRows(product, true));
  const [problem, setProblem] = useState("");
  const [others, setOthers] = useState<SiteProduct[]>([]);
  const copyable = others.filter((o) => o.id !== product.id);

  // Products that already have choices, to copy from. Only a few are asked for, however many products there are.
  useEffect(() => {
    // Copying reads one website's products, so the account-wide list goes without it.
    if (base) return;
    let live = true;
    fetchProducts({ withChoices: true, perPage: 50, sort: "newest" }).then((r) => live && setOthers(r.data)).catch(() => undefined);
    return () => { live = false; };
  }, [base]);

  const setGroup = (gi: number, patch: Partial<Group>) => setGroups(groups.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const setRow = (gi: number, ci: number, patch: Partial<Row>) => setGroup(gi, { choices: groups[gi].choices.map((c, i) => (i === ci ? { ...c, ...patch } : c)) });
  const add = (name: string) => setGroups([...groups, { name, required: name !== "Extras", multiple: name === "Extras", max: "", choices: (START[name] ?? []).map((n) => ({ name: n, price: "", available: true, preset: false })) }]);

  async function save() {
    const out: ChoiceGroupInput[] = [];
    for (const g of groups) {
      const choices = g.choices.filter((c) => c.name.trim());
      if (!g.name.trim() && choices.length === 0) continue;
      if (!g.name.trim()) return setProblem("Give every group a name, like Protein or Extras.");
      if (choices.length === 0) return setProblem(`Add at least one choice to ${g.name.trim()}, or remove the group.`);
      const prices = choices.map((c) => (c.price.trim() === "" || c.price.trim() === "-" ? 0 : Number(c.price)));
      if (prices.some((n) => !Number.isInteger(n) || Math.abs(n) > 1_000_000)) return setProblem(`Prices in ${g.name.trim()} should be whole naira, like 500 or -300.`);
      out.push({
        ...(g.id ? { id: g.id } : {}),
        name: g.name.trim(),
        required: g.required,
        multiple: g.multiple,
        max_picks: g.multiple && g.max.trim() ? Math.max(1, Math.round(Number(g.max))) : null,
        choices: choices.map((c, i) => ({ ...(c.id ? { id: c.id } : {}), name: c.name.trim(), price_delta_naira: prices[i], is_available: c.available, is_default: c.preset })),
      });
    }
    setProblem("");
    await run(async () => {
      const saved = await saveProductChoices(product.id, out, base);
      onChange(saved);
      setGroups(toRows(saved, true));
    }, "Choices saved.");
  }

  return (
    <div className="rounded-[14px] border border-line bg-sand p-3">
      <p className="m-0 text-[15px] font-bold">What customers pick</p>
      <p className="m-0 mt-0.5 text-[13px] text-muted">For example Protein (Beef +₦1,500) or Extras. The price updates as they choose. Use a minus for a cheaper choice.</p>

      <ul className="m-0 mt-3 list-none space-y-3 p-0">
        {groups.map((g, gi) => (
          <li key={g.id ?? `new-${gi}`} className="rounded-[12px] border border-line-strong bg-card p-3">
            <div className="flex items-center gap-2">
              <input className={field} aria-label="Group name" placeholder="Protein, Size, Extras…" maxLength={60} value={g.name} onChange={(e) => setGroup(gi, { name: e.target.value })} />
              <button type="button" className={small} aria-label="Remove group" onClick={() => window.confirm(`Remove ${g.name || "this group"}?`) && setGroups(groups.filter((_, i) => i !== gi))}>Remove</button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
              <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="size-[18px] accent-brand-500" checked={g.required} onChange={(e) => setGroup(gi, { required: e.target.checked })} /> Customer must choose</label>
              <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="size-[18px] accent-brand-500" checked={g.multiple} onChange={(e) => setGroup(gi, { multiple: e.target.checked })} /> Can pick more than one</label>
              {g.multiple && (
                <label className="flex items-center gap-2">Up to <input className={cn(field, "w-16")} inputMode="numeric" placeholder="any" value={g.max} onChange={(e) => setGroup(gi, { max: e.target.value.replace(/\D/g, "").slice(0, 2) })} /></label>
              )}
            </div>

            <ul className="m-0 mt-3 list-none space-y-2 p-0">
              {g.choices.map((c, ci) => (
                <li key={c.id ?? `c-${ci}`} className="rounded-[10px] border border-line p-2">
                  <div className="flex items-center gap-2">
                    <input className={field} aria-label="Choice name" placeholder="Beef" maxLength={60} value={c.name} onChange={(e) => setRow(gi, ci, { name: e.target.value })} />
                    <span className="flex shrink-0 items-center gap-1 text-[14px] text-muted">₦<input className={cn(field, "w-24")} inputMode="numeric" aria-label="Price change in naira" placeholder="0" value={c.price} onChange={(e) => setRow(gi, ci, { price: e.target.value.replace(/[^\d-]/g, "").replace(/(?!^)-/g, "").slice(0, 8) })} /></span>
                    <button type="button" className={small} aria-label="Remove choice" onClick={() => setGroup(gi, { choices: g.choices.filter((_, i) => i !== ci) })}>×</button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                    <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" className="size-4 accent-brand-500" checked={!c.available} onChange={(e) => setRow(gi, ci, { available: !e.target.checked })} /> Sold out today</label>
                    <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" className="size-4 accent-brand-500" checked={c.preset} onChange={(e) => setGroup(gi, { choices: g.choices.map((x, i) => (i === ci ? { ...x, preset: e.target.checked } : g.multiple ? x : { ...x, preset: false })) })} /> Ticked to start</label>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" className={cn(small, "mt-2")} onClick={() => setGroup(gi, { choices: [...g.choices, { name: "", price: "", available: true, preset: false }] })}>Add a choice</button>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted">Add:</span>
        {Object.keys(START).map((name) => (
          <button key={name} type="button" className={small} disabled={groups.length >= 8} onClick={() => add(name)}>{name}</button>
        ))}
        <button type="button" className={small} disabled={groups.length >= 8} onClick={() => setGroups([...groups, { name: "", required: false, multiple: false, max: "", choices: [{ name: "", price: "", available: true, preset: false }] }])}>Your own</button>
      </div>

      {copyable.length > 0 && (
        <label className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          Copy from another item
          <select className={cn(field, "h-8 w-auto text-[13px]")} value="" onChange={(e) => {
            const from = copyable.find((o) => o.id === Number(e.target.value));
            if (from) setGroups([...groups, ...toRows(from, false)].slice(0, 8));
          }}>
            <option value="">Choose an item…</option>
            {copyable.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
      )}

      {problem && <p role="alert" className="m-0 mt-3 text-sm font-semibold text-red-600">{problem}</p>}
      <button type="button" disabled={busy} onClick={() => void save()} className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">{busy ? "Saving…" : "Save choices"}</button>
    </div>
  );
}
