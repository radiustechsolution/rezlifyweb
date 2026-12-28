"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ListingCard } from "@/components/listing/ListingCard";
import type { ListingSummary } from "@/lib/types";
import { fitMakes, namesFor, useVehicleLists } from "@/lib/vehicles";
import { cn } from "@/lib/utils";
import { VehiclePick } from "./VehiclePick";

const YEARS = Array.from({ length: 48 }, (_, i) => String(2027 - i));
const KEY = "rezlify:my-vehicle";

/** "Parts for my car": only parts whose ad names this vehicle, or says they fit any. */
export function PartsFinder() {
  const lists = useVehicleLists();
  const [car, setCar] = useState({ make: "", model: "", year: "" });
  const [group, setGroup] = useState("");
  const [rows, setRows] = useState<ListingSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const makes = fitMakes(lists);

  // Their vehicle is remembered on this phone.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setCar(JSON.parse(saved));
    } catch {
      /* storage unavailable */
    }
  }, []);
  const pick = (patch: Partial<typeof car>) =>
    setCar((cur) => {
      const next = { ...cur, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ category: "vehicle-parts" });
    if (car.make) params.set("fit_make", car.make);
    if (car.model) params.set("fit_model", car.model);
    if (car.year) params.set("fit_year", car.year);
    if (group) params.set("f_group", group);
    const wait = window.setTimeout(() => {
      setFailed(false);
      fetch(`/api/listings?${params}`, { headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((b: { data: ListingSummary[] }) => live && setRows(b.data))
        .catch(() => live && setFailed(true));
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(wait);
    };
  }, [car, group]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Parts for my vehicle</h1>
      <p className="mt-1 text-sm text-muted">Pick your vehicle and see only the parts that fit it.</p>
      <div className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-3">
        <VehiclePick label="Make" value={car.make} names={makes.map((m) => m.name)} onChange={(make) => pick({ make, model: "" })} />
        <VehiclePick key={car.make} label="Model" value={car.model} names={makes.find((m) => m.name === car.make)?.children ?? []} placeholder="Any model" onChange={(model) => pick({ model })} />
        <VehiclePick label="Year" value={car.year} names={YEARS} typed={false} placeholder="Any year" onChange={(year) => pick({ year })} />
      </div>
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {["", ...namesFor(lists, "part", {})].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={cn("h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold", group === g ? "border-ink bg-ink text-white" : "border-line-strong bg-card")}>
            {g || "All parts"}
          </button>
        ))}
      </div>

      {failed ? (
        <p className="py-10 text-sm text-muted">We couldn&apos;t load the parts. Please check your connection and try again.</p>
      ) : rows === null ? (
        <p className="py-10 text-sm text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="py-10 text-sm text-muted">
          No parts match yet. <Link href="/sell" className="font-semibold text-ink underline underline-offset-4">Selling parts? Post one free.</Link>
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {rows.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
      <p className="mt-6 rounded-2xl border border-line bg-paper p-4 text-xs leading-relaxed text-muted">Always confirm the part number, or take the old part along, before you pay.</p>
    </div>
  );
}
