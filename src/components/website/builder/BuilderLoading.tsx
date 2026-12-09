"use client";

import { useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

/** The builder's own light or dark choice (shared key), so the loading screen matches before the builder has opened. */
const THEME_KEY = "rz_builder_theme";

function readDark(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

const never = () => () => {};

/** Reads the choice on the device, and answers "light" for the server's first draw so the two agree. */
function useDark() {
  return useSyncExternalStore(never, readDark, () => false);
}

const bar = "animate-pulse rounded-[8px] bg-line motion-reduce:animate-none";

/** The animated logo inside a turning ring: the loader on its own, for any size of space. */
export function LoaderMark({ size = "lg", label }: { size?: "sm" | "lg"; label?: string }) {
  const big = size === "lg";
  const dark = useDark();
  return (
    <span className="flex flex-col items-center gap-3">
      <span className={cn("relative flex items-center justify-center", big ? "size-24" : "size-14")}>
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-line-strong/50 border-t-brand-500 motion-reduce:animate-none" aria-hidden="true" />
        <span className={cn("flex items-center justify-center bg-card/95 shadow-lift ring-1 ring-line", big ? "size-[72px] rounded-[22px]" : "size-10 rounded-[14px]")}>
          <LogoMark tone={dark ? "dark" : "light"} className={big ? "size-10" : "size-6"} title="Loading" loading />
        </span>
      </span>
      {label && <span className="m-0 text-[14px] font-semibold text-ink">{label}</span>}
    </span>
  );
}

/**
 * The screen shown while a part of the builder opens: a faint outline of the builder behind a blurred
 * glass layer, with the loader in the middle. It waits a moment before it fades in, so a page that opens
 * straight away never flashes it.
 */
export function BuilderLoading({ label = "Loading…" }: { label?: string }) {
  const dark = useDark();

  return (
    <div role="status" aria-live="polite" aria-label={label} className={cn("fixed inset-0 z-[70] text-ink", dark && "builder-dark")} style={{ animation: "bl-in 0.3s ease-out 0.12s both" }}>
      <style>{`@keyframes bl-in{from{opacity:0}to{opacity:1}}`}</style>

      {/* A faint outline of the builder, so the blur has something to blur */}
      <div aria-hidden="true" className="absolute inset-0 flex flex-col gap-2 bg-sand p-2 sm:gap-3 sm:p-3">
        <div className="flex h-[62px] shrink-0 items-center gap-3 rounded-[18px] border border-line bg-card px-3">
          <span className={cn(bar, "size-10 rounded-[12px]")} />
          <span className="flex flex-col gap-1.5">
            <span className={cn(bar, "h-3.5 w-32")} />
            <span className={cn(bar, "h-2.5 w-24")} />
          </span>
          <span className="ml-auto flex gap-2">
            <span className={cn(bar, "size-10 rounded-[12px]")} />
            <span className={cn(bar, "hidden h-10 w-28 rounded-[12px] sm:block")} />
          </span>
        </div>
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
          <div className="hidden flex-col gap-3 rounded-[18px] border border-line bg-card p-4 lg:flex">
            <span className={cn(bar, "h-4 w-1/2")} />
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={cn(bar, "h-12 w-full rounded-[12px]")} />
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-[18px] border border-line bg-card p-4">
            <span className={cn(bar, "h-4 w-1/3")} />
            <span className={cn(bar, "min-h-0 flex-1 rounded-[14px]")} />
          </div>
          <div className="hidden flex-col gap-3 rounded-[18px] border border-line bg-card p-4 lg:flex">
            <span className={cn(bar, "h-4 w-2/5")} />
            {[0, 1, 2].map((i) => (
              <span key={i} className={cn(bar, "h-24 w-full rounded-[12px]")} />
            ))}
          </div>
        </div>
      </div>

      {/* The glass */}
      <div aria-hidden="true" className="absolute inset-0 bg-sand/55 backdrop-blur-xl" />

      <div className="relative flex h-full items-center justify-center px-6 text-center">
        <LoaderMark label={label} />
      </div>
    </div>
  );
}
