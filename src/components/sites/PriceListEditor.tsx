"use client";

import type { Handover, PriceItem, PriceList } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * "Order by item" for the request form: the owner's price list. Customers tap + and − on each
 * item, see an estimate, choose pick-up or drop-off and a date. Good for laundry, tailoring,
 * cleaning, car wash, makeup… Prices are optional ("price on request").
 */

const label = "mb-1.5 block text-sm font-semibold";
const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] focus:border-ink/40 focus:outline-none";

const MAX = { groups: 6, itemsPerGroup: 30, items: 60 };

const HANDOVERS: { key: Handover; label: string }[] = [
  { key: "pickup", label: "We pick up from customers" },
  { key: "dropoff", label: "Customers drop off with us" },
  { key: "home", label: "We come to the customer's place" },
];

const UNITS = ["per piece", "per kg", "per bag", "per room", "per hour", "per person", "per car", "per yard"];

/** Ready-made lists to start from: names only, the owner puts their own prices. */
const STARTERS: { name: string; handover: Handover[]; groups: { name: string | null; items: [string, string?][] }[] }[] = [
  {
    name: "Laundry",
    handover: ["pickup", "dropoff"],
    groups: [
      { name: "Wash & iron", items: [["Shirt", "per piece"], ["Trouser", "per piece"], ["T-shirt", "per piece"], ["Gown or dress", "per piece"], ["Native (2 pieces)", "per piece"], ["Agbada (3 pieces)", "per piece"]] },
      { name: "Bulky items", items: [["Bedsheet", "per piece"], ["Duvet", "per piece"], ["Curtain", "per piece"], ["Towel", "per piece"]] },
      { name: "Iron only", items: [["Shirt", "per piece"], ["Trouser", "per piece"]] },
    ],
  },
  {
    name: "Dry cleaning",
    handover: ["pickup", "dropoff"],
    groups: [{ name: "Dry clean", items: [["Suit (2 pieces)", "per piece"], ["Blazer", "per piece"], ["Wedding gown", "per piece"], ["Agbada", "per piece"], ["Coat", "per piece"]] }],
  },
  {
    name: "Tailoring",
    handover: ["dropoff", "home"],
    groups: [
      { name: "Sew", items: [["Senator", "per piece"], ["Kaftan", "per piece"], ["Gown", "per piece"], ["Skirt and blouse", "per piece"]] },
      { name: "Adjust", items: [["Shorten trouser", "per piece"], ["Take in or let out", "per piece"], ["Fix zip", "per piece"]] },
    ],
  },
  {
    name: "Cleaning",
    handover: ["home"],
    groups: [{ name: null, items: [["Bedroom", "per room"], ["Sitting room", "per room"], ["Bathroom", "per room"], ["Kitchen", "per room"], ["Sofa (per seat)", "per piece"], ["Rug or carpet", "per piece"]] }],
  },
  {
    name: "Car wash",
    handover: ["dropoff", "home"],
    groups: [{ name: null, items: [["Saloon car", "per car"], ["SUV", "per car"], ["Bus", "per car"], ["Interior cleaning", "per car"], ["Engine wash", "per car"]] }],
  },
  {
    name: "Hair & makeup",
    handover: ["dropoff", "home"],
    groups: [{ name: null, items: [["Bride", "per person"], ["Bridesmaid", "per person"], ["Guest makeup", "per person"], ["Gele tying", "per person"]] }],
  },
];

const empty: PriceList = { on: true, dates: true, handover: ["pickup", "dropoff"], groups: [{ name: null, items: [] }] };

export function PriceListEditor({ value, onChange }: { value: PriceList | null | undefined; onChange: (list: PriceList | null) => void }) {
  const list = value ?? null;
  const total = list?.groups.reduce((n, g) => n + g.items.length, 0) ?? 0;

  const set = (patch: Partial<PriceList>) => onChange({ ...(list ?? empty), ...patch });
  const setGroup = (gi: number, patch: Partial<PriceList["groups"][number]>) => set({ groups: list!.groups.map((g, j) => (j === gi ? { ...g, ...patch } : g)) });
  const setItem = (gi: number, ii: number, patch: Partial<PriceItem>) => setGroup(gi, { items: list!.groups[gi].items.map((it, j) => (j === ii ? { ...it, ...patch } : it)) });
  const move = <T,>(arr: T[], i: number, d: number) => {
    const next = [...arr];
    const [x] = next.splice(i, 1);
    next.splice(Math.max(0, Math.min(next.length, i + d)), 0, x);
    return next;
  };

  function start(s: (typeof STARTERS)[number]) {
    onChange({
      on: true,
      dates: true,
      handover: s.handover,
      groups: s.groups.map((g) => ({ name: g.name, items: g.items.map(([name, unit]) => ({ name, price: null, unit: unit ?? null })) })),
    });
  }

  return (
    <div className="space-y-4">
      <label className="flex items-start gap-2.5">
        <input type="checkbox" checked={Boolean(list?.on)} onChange={(e) => (list ? set({ on: e.target.checked }) : onChange(e.target.checked ? empty : null))} className="mt-1 h-4 w-4" />
        <span>
          <span className="block text-sm font-semibold">Let customers order by item</span>
          <span className="block text-xs text-muted">They tap + and − on each item (5 shirts, 2 duvets…), see an estimate and send it. You confirm the final price.</span>
        </span>
      </label>

      {list?.on ? (
        <>
          {total === 0 ? (
            <div>
              <span className={label}>Start from a ready-made list</span>
              <div className="flex flex-wrap gap-1.5">
                {STARTERS.map((s) => (
                  <button key={s.name} type="button" onClick={() => start(s)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink/30">
                    {s.name}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">Then put your own prices. Leave a price empty for &quot;price on request&quot;.</p>
            </div>
          ) : null}

          {list.groups.map((g, gi) => (
            <div key={gi} className="rounded-xl border border-line p-3">
              <div className="flex items-center gap-2">
                <input value={g.name ?? ""} maxLength={40} onChange={(e) => setGroup(gi, { name: e.target.value || null })} placeholder={list.groups.length > 1 ? "Group name, e.g. Wash & iron" : "Group name (optional)"} className={cn(field, "font-semibold")} />
                {list.groups.length > 1 ? (
                  <>
                    <IconBtn label="Move group up" onClick={() => set({ groups: move(list.groups, gi, -1) })} disabled={gi === 0}>
                      ↑
                    </IconBtn>
                    <IconBtn label="Remove group" onClick={() => set({ groups: list.groups.filter((_, j) => j !== gi) })}>
                      ✕
                    </IconBtn>
                  </>
                ) : null}
              </div>

              <div className="mt-2 space-y-2">
                {g.items.map((it, ii) => (
                  <div key={ii} className="grid grid-cols-[1fr_88px] gap-1.5 rounded-lg bg-sand/60 p-2 sm:grid-cols-[1fr_96px_104px_auto]">
                    <input value={it.name} maxLength={60} onChange={(e) => setItem(gi, ii, { name: e.target.value })} placeholder="Item, e.g. Shirt" className={field} aria-label="Item" />
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted">₦</span>
                      <input
                        inputMode="numeric"
                        value={it.price ?? ""}
                        onChange={(e) => {
                          const d = e.target.value.replace(/\D/g, "").slice(0, 8);
                          setItem(gi, ii, { price: d ? Number(d) : null });
                        }}
                        placeholder="Price"
                        className={cn(field, "pl-6")}
                        aria-label="Price"
                      />
                    </div>
                    <select value={it.unit ?? ""} onChange={(e) => setItem(gi, ii, { unit: e.target.value || null })} className={cn(field, "px-2 text-[13px]")} aria-label="Unit">
                      <option value="">No unit</option>
                      {[...new Set([...UNITS, ...(it.unit ? [it.unit] : [])])].map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <IconBtn label="Move up" onClick={() => setGroup(gi, { items: move(g.items, ii, -1) })} disabled={ii === 0}>
                        ↑
                      </IconBtn>
                      <IconBtn label="Remove item" onClick={() => setGroup(gi, { items: g.items.filter((_, j) => j !== ii) })}>
                        ✕
                      </IconBtn>
                    </div>
                  </div>
                ))}
              </div>
              {g.items.length < MAX.itemsPerGroup && total < MAX.items ? (
                <button type="button" onClick={() => setGroup(gi, { items: [...g.items, { name: "", price: null, unit: g.items.at(-1)?.unit ?? null }] })} className="mt-2 text-sm font-semibold text-brand-700">
                  + Add an item
                </button>
              ) : null}
            </div>
          ))}

          {list.groups.length < MAX.groups ? (
            <button type="button" onClick={() => set({ groups: [...list.groups, { name: null, items: [] }] })} className="text-sm font-semibold text-brand-700">
              + Add a group (e.g. Dry clean, Iron only)
            </button>
          ) : null}
          <p className="text-xs text-muted">
            {total} of {MAX.items} items
          </p>

          <div>
            <span className={label}>How do jobs reach you?</span>
            <div className="space-y-1.5">
              {HANDOVERS.map((h) => (
                <label key={h.key} className="flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={list.handover.includes(h.key)}
                    onChange={(e) => set({ handover: e.target.checked ? HANDOVERS.map((x) => x.key).filter((k) => k === h.key || list.handover.includes(k)) : list.handover.filter((k) => k !== h.key) })}
                    className="h-4 w-4"
                  />
                  {h.label}
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={list.dates} onChange={(e) => set({ dates: e.target.checked })} className="h-4 w-4" />
            Ask customers for a date
          </label>
        </>
      ) : null}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm text-muted hover:bg-card hover:text-ink disabled:opacity-30">
      {children}
    </button>
  );
}
