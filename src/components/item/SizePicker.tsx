"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export type ListingSize = { label: string; left: number };

/** The size picked on the ad page, shared by the chips and the Buy now buttons. */
const picked = new Map<string, string>();
const listeners = new Set<() => void>();
let asked = "";
const emit = () => listeners.forEach((f) => f());
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

export function usePickedSize(listingId: string): string | null {
  return useSyncExternalStore(subscribe, () => picked.get(listingId) ?? null, () => null);
}

/** Buy now was pressed with no size: say so beside the chips and bring them into view. */
export function askForSize(listingId: string) {
  asked = listingId;
  emit();
  document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function SizeChips({ sizes, value, onPick }: { sizes: ListingSize[]; value: string | null; onPick: (label: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Size">
      {sizes.map((s) => (
        <button
          key={s.label}
          type="button"
          disabled={s.left < 1}
          aria-pressed={value === s.label}
          aria-label={s.left < 1 ? `Size ${s.label}, sold out` : `Size ${s.label}`}
          onClick={() => onPick(s.label)}
          className={cn(
            "h-11 min-w-12 rounded-[10px] border px-3 text-sm font-semibold transition-colors",
            value === s.label ? "border-ink bg-ink text-white" : "border-line-strong bg-card hover:border-ink/40",
            s.left < 1 && "cursor-not-allowed border-line text-subtle line-through hover:border-line",
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

export function sizeNote(sizes: ListingSize[], value: string | null): string {
  const size = sizes.find((s) => s.label === value);
  if (size) return `${size.left} left in ${size.label}`;
  return sizes.every((s) => s.left < 1) ? "Every size is sold out right now." : "Choose a size.";
}

export function SizePicker({ listingId, sizes }: { listingId: string; sizes: ListingSize[] }) {
  const value = usePickedSize(listingId);
  const missed = useSyncExternalStore(subscribe, () => asked === listingId && !picked.has(listingId), () => false);

  return (
    <div id="size-picker" className="mt-4">
      <p className="mb-2 text-sm font-bold">Size</p>
      <SizeChips
        sizes={sizes}
        value={value}
        onPick={(label) => {
          picked.set(listingId, label);
          emit();
        }}
      />
      <p className={cn("mt-2 text-xs", missed ? "font-semibold text-danger-600" : "text-muted")} aria-live="polite">
        {sizeNote(sizes, value)}
      </p>
    </div>
  );
}
