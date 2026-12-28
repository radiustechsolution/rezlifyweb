"use client";

import { emptyFit, fitMakes, type Fit, type VehicleLists } from "@/lib/vehicles";
import { VehiclePick } from "./VehiclePick";

const YEARS = Array.from({ length: 48 }, (_, i) => String(2027 - i));

/** Which vehicles a part fits. */
export function FitsEditor({ fits, lists, onChange, error }: { fits: Fit[]; lists: VehicleLists; onChange: (f: Fit[]) => void; error?: string }) {
  const rows = fits.length ? fits : [emptyFit];
  const makes = fitMakes(lists);
  const set = (i: number, patch: Partial<Fit>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">Which vehicle does it fit? *</p>
      {rows.map((fit, i) => (
        <div key={i} className="grid gap-3 rounded-xl border border-line bg-card p-3 sm:grid-cols-2">
          <VehiclePick label="Make" value={fit.make} names={makes.map((m) => m.name)} onChange={(make) => set(i, { make, model: "" })} />
          <VehiclePick key={fit.make} label="Model" value={fit.model} names={makes.find((m) => m.name === fit.make)?.children ?? []} placeholder="Any model" onChange={(model) => set(i, { model })} />
          <VehiclePick label="From year" value={fit.from} names={YEARS} typed={false} placeholder="Any year" onChange={(from) => set(i, { from })} />
          <VehiclePick label="To year" value={fit.to} names={YEARS} typed={false} placeholder="Any year" onChange={(to) => set(i, { to })} />
          {rows.length > 1 && (
            <button type="button" className="justify-self-start text-xs font-semibold text-danger-600" onClick={() => onChange(rows.filter((_, n) => n !== i))}>
              Remove this vehicle
            </button>
          )}
        </div>
      ))}
      {rows.length < 10 && (
        <button type="button" className="h-10 rounded-full border border-dashed border-line-strong px-4 text-[13px] font-semibold" onClick={() => onChange([...rows, emptyFit])}>
          + Also fits another vehicle
        </button>
      )}
      {error ? <p className="text-sm font-semibold text-danger-600">{error}</p> : null}
    </div>
  );
}
