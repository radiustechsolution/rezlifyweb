"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Ico } from "./icons";

/** One titled, collapsible part of a side panel. */
export function Group({ title, hint, icon, defaultOpen = false, children }: { title: string; hint?: string; icon?: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-line last:border-b-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
        {icon && <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px] transition-colors", open ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-500")}><Ico name={icon} /></span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold">{title}</span>
          {hint && !open && <span className="block truncate text-[12px] text-muted">{hint}</span>}
        </span>
        <svg viewBox="0 0 20 20" className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 8l5 5 5-5" />
        </svg>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

/** The card every side panel sits in. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-[18px] border border-line bg-card shadow-card", className)}>{children}</div>;
}

export const fieldClass = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
export const smallButton = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
