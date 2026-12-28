"use client";

import { FitsEditor } from "../vehicles/FitsEditor";
import { VehiclePick } from "../vehicles/VehiclePick";
import { namesFor, useVehicleLists } from "@/lib/vehicles";
import { useEffect, useState } from "react";
import { SizeSelect } from "@/components/ui/SizeSelect";
import { TownPicker } from "@/components/ui/TownPicker";
import { rootCategories, isChatOnly } from "@/lib/mock/categories";
import { cleanSpecs, conditionsFor, visibleFields } from "@/lib/mock/category-fields";
import { states } from "@/lib/mock/locations";
import { marketCall, type MarketInput, type MarketState, type SiteProduct } from "@/lib/site-products";
import { chartFor } from "@/lib/sizes";
import { cn } from "@/lib/utils";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] focus:border-ink/40 focus:outline-none";
const label = "mb-1 block text-[13px] font-semibold";

const STATUS: Record<string, string> = {
  active: "Live in the marketplace.",
  pending_review: "Being checked. It goes live once approved.",
  rejected: "Not approved.",
  sold: "Sold out. Add stock and it comes back.",
  paused: "Paused in My ads.",
  removed: "Taken down. Contact support.",
};

const EMPTY: MarketInput = { category: "", condition: "", state: "", city: "", delivery: ["meetup"], specs: {} };

const fromListing = (s: MarketState): MarketInput =>
  s.listing
    ? { category: s.listing.category, condition: s.listing.condition, state: s.listing.state ?? "", city: s.listing.city ?? "", delivery: s.listing.delivery, specs: s.listing.specs, contact_phone: s.listing.contactPhone ?? "", fits: (s.listing.fits ?? []).map((f) => ({ make: f.make, model: f.model ?? "", from: f.from ? String(f.from) : "", to: f.to ? String(f.to) : "" })) }
    : EMPTY;

/**
 * "Sell in the marketplace" on a product. Off until the owner switches it on; only then are the marketplace's own
 * questions asked (category, condition, place, delivery). Name, price, photos and About come from the product.
 */
export function MarketSwitch({ product, onChanged }: { product: SiteProduct; onChanged?: () => void }) {
  const [state, setState] = useState<MarketState | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MarketInput>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  // Asked again whenever the product is saved, so "what is missing" is never out of date.
  const stamp = `${product.id}|${product.name}|${product.priceNaira}|${product.stock}|${product.trackStock}|${product.description}|${product.photos.length}|${product.leadDays}|${product.unit}|${product.choiceGroups?.length}|${product.options.length}`;
  useEffect(() => {
    let live = true;
    marketCall(product.id)
      .then((s) => {
        if (!live) return;
        setState(s);
        setForm((cur) => (s.listing ? fromListing(s) : cur));
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load the marketplace details."));
    return () => {
      live = false;
    };
  }, [product.id, stamp]);

  const lists = useVehicleLists(isChatOnly(form.category));

  if (!state) return <p className="m-0 text-[13px] text-muted">{error || "Loading marketplace…"}</p>;

  const { listing, problems } = state;
  const on = !!listing || open;
  const removed = listing?.status === "removed";
  // A product with sizes has its stock counted per size, so the ad's own single size box is not asked.
  const sized = product.options.some((o) => o.kind === "size");
  const fields = (form.category ? visibleFields(form.category, form.specs) : []).filter((f) => !sized || !["size", "shoe_size"].includes(f.key));
  const set = (patch: Partial<MarketInput>) => {
    setDone("");
    setForm((cur) => ({ ...cur, ...patch }));
  };
  const setSpec = (key: string, value: string) => set({ specs: cleanSpecs(form.category, { ...form.specs, [key]: value }) });
  const delivery = (key: string, ticked: boolean) => set({ delivery: ticked ? [...form.delivery.filter((d) => d !== key), key] : form.delivery.filter((d) => d !== key) });

  async function change(method: "PUT" | "DELETE") {
    setError("");
    setDone("");
    if (method === "PUT") {
      const missing = !form.category ? "Choose a category." : !form.condition ? "Choose the condition." : !form.state || !form.city ? "Choose the state and city." : !form.delivery.length ? "Pick at least one way buyers get it." : "";
      if (missing) return setError(missing);
    }
    setBusy(true);
    try {
      const next = await marketCall(product.id, method, method === "PUT" ? form : undefined);
      setState(next);
      setOpen(false);
      setForm(fromListing(next));
      setDone(method === "DELETE" ? "Taken out of the marketplace." : listing ? "Saved." : next.listing?.status === "active" ? "It is now in the marketplace." : "Sent to be checked.");
      onChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function toggle() {
    setError("");
    setDone("");
    if (listing) {
      if (window.confirm("Take it out of the marketplace? The product stays in your list and on your websites.")) void change("DELETE");
      return;
    }
    setOpen(!open);
  }

  return (
    <section aria-label="Sell in the marketplace" className="space-y-3 rounded-[14px] border border-line p-3.5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[14px] font-extrabold">Sell in the marketplace</p>
          <p className="m-0 mt-0.5 text-[12.5px] text-muted">
            {on ? "Name, price, photos and About come from this product." : "People searching Rezlify can find it and buy it. Same product, same stock as your websites."}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label="Sell in the marketplace" disabled={busy || removed} onClick={toggle} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", on ? "bg-ink" : "bg-line-strong")}>
          <span className={cn("absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
        </button>
      </div>

      {listing && (
        <p className="m-0 text-[13px] font-semibold">
          {STATUS[listing.status] ?? listing.status}
          {listing.status === "rejected" && listing.reason ? ` ${listing.reason}` : ""}
        </p>
      )}

      {on && !listing && problems.length > 0 && (
        <div className="rounded-[10px] bg-sand px-3 py-2.5 text-[12.5px]">
          <p className="m-0 font-bold">First, finish these above:</p>
          <ul className="m-0 mt-1 list-disc pl-4">
            {problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      )}

      {on && !removed && (listing || problems.length === 0) && (
        <>
          <label className="block">
            <span className={label}>Category</span>
            <select className={field} value={form.category} disabled={busy} onChange={(e) => set({ category: e.target.value, condition: "", specs: {} })}>
              <option value="">Choose</option>
              {rootCategories.filter((r) => r.slug !== "property").map((root) => (
                <optgroup key={root.slug} label={root.name}>
                  {root.children.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {form.category && (
            <label className="block">
              <span className={label}>Condition</span>
              <select className={field} value={form.condition} disabled={busy} onChange={(e) => set({ condition: e.target.value })}>
                <option value="">Choose</option>
                {conditionsFor(form.category).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
          )}
          {fields.map((f) => {
            const title = `${f.label}${f.required ? " *" : ""}`;
            const value = form.specs[f.key] ?? "";
            if (f.list) {
              const child = f.key === "make" ? "model" : f.key === "group" ? "part" : null;
              return <VehiclePick key={`${f.key}-${f.list.includes(":") ? form.specs[f.list.split(":")[1]] ?? "" : ""}`} label={title} value={value} names={namesFor(lists, f.list, form.specs)} onChange={(v) => set({ specs: cleanSpecs(form.category, { ...form.specs, [f.key]: v, ...(child && v !== value ? { [child]: "" } : {}) }) })} />;
            }
            const chart = chartFor(form.category, f.key);
            if (chart) return <SizeSelect key={f.key} chart={chart} label={title} name={`market_${f.key}`} value={value} onChange={(v) => setSpec(f.key, v)} />;
            if (f.type === "boolean") {
              return (
                <label key={f.key} className="flex items-center gap-2.5 text-[13px] font-semibold">
                  <input type="checkbox" className="size-4" checked={value === "yes"} disabled={busy} onChange={(e) => setSpec(f.key, e.target.checked ? "yes" : "")} />
                  {f.label}
                </label>
              );
            }
            return (
              <label key={f.key} className="block">
                <span className={label}>{title}</span>
                {f.type === "select" ? (
                  <select className={field} value={value} disabled={busy} onChange={(e) => setSpec(f.key, e.target.value)}>
                    <option value="">Choose</option>
                    {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input className={field} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} value={value} disabled={busy} onChange={(e) => setSpec(f.key, f.type === "number" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value)} />
                )}
              </label>
            );
          })}
          {form.specs.fit === "A particular vehicle" && <FitsEditor fits={form.fits ?? []} lists={lists} onChange={(fits) => set({ fits })} />}
          {isChatOnly(form.category) && (
            <label className="block">
              <span className={label}>Phone number to show (optional)</span>
              <input className={field} inputMode="tel" maxLength={20} value={form.contact_phone ?? ""} disabled={busy} placeholder="0803 123 4567" onChange={(e) => set({ contact_phone: e.target.value })} />
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={label}>State</span>
              <select className={field} value={form.state} disabled={busy} onChange={(e) => set({ state: e.target.value, city: "" })}>
                <option value="">Choose</option>
                {states.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
              </select>
            </label>
            <div>
              <TownPicker state={form.state} value={form.city} onChange={(city) => set({ city })} name="market_city" label="City" />
            </div>
          </div>
          <fieldset className={isChatOnly(form.category) ? "hidden" : "m-0 border-0 p-0"}>
            <legend className={label}>How buyers get it</legend>
            {[["seller_delivery", "I deliver to them"], ["meetup", "We meet up"]].map(([key, text]) => (
              <label key={key} className="mt-1 flex items-center gap-2.5 text-[13px]">
                <input type="checkbox" className="size-4" checked={form.delivery.includes(key)} disabled={busy} onChange={(e) => delivery(key, e.target.checked)} />
                {text}
              </label>
            ))}
          </fieldset>
          {isChatOnly(form.category) && <p className="m-0 rounded-[10px] bg-sand px-3 py-2.5 text-[12.5px]">Vehicles and parts aren&apos;t paid for on Rezlify: buyers chat or call you.</p>}
          <p className="m-0 rounded-[10px] bg-sand px-3 py-2.5 text-[12.5px]">One stock for everywhere: a sale on your website or in the marketplace comes off the same number.</p>
          <button type="button" disabled={busy} onClick={() => void change("PUT")} className="h-11 w-full rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-40">
            {busy ? "Saving…" : listing ? "Save marketplace details" : "Show in marketplace"}
          </button>
        </>
      )}

      {error && <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">{error}</p>}
      {done && <p role="status" className="m-0 text-[13px] font-semibold">{done}</p>}
    </section>
  );
}
