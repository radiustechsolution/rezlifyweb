"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** The search box of the Aisles hero: it opens the shop with the search already filled in. */
export function AisleSearch({ base, placeholder, enabled }: { base: string; placeholder: string; enabled: boolean }) {
  const [q, setQ] = useState("");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enabled) return;
    const word = q.trim();
    window.location.href = `${base}${word ? `?q=${encodeURIComponent(word)}` : ""}#shop`;
  };
  return (
    <form onSubmit={go} role="search" className="flex w-full max-w-[560px] items-center gap-2 rounded-full border bg-[var(--an-card)] p-1.5 pl-5" style={{ borderColor: "var(--an-line)" }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder={placeholder} aria-label="Search the shop" className={cn("min-h-11 min-w-0 flex-1 border-0 bg-transparent text-base outline-none")} style={{ color: "var(--an-tx)" }} />
      <button type="submit" className="an-btn min-h-11 shrink-0 cursor-pointer rounded-full border-0 px-5 text-sm font-bold" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>Search</button>
    </form>
  );
}
