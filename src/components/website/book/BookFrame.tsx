"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { Ico } from "../builder/icons";

const THEME_KEY = "rz_builder_theme";
type Theme = "light" | "dark";

function startTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export const iconButton = "flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";
export const gradientButton = "inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50";
export const smallButton = "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
export const fieldClass = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";

/** The page around the book screens: the top bar, the light or dark choice, and the sign-in check. */
export function BookFrame({ title, sub, backHref, backLabel, next, right, children }: { title: string; sub?: string; backHref: string; backLabel: string; next: string; right?: React.ReactNode; children: React.ReactNode }) {
  const session = useSessionStatus();
  const [theme, setTheme] = useState<Theme>(startTheme);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent(next)}`);
  }, [session, next]);

  function toggleTheme() {
    const n: Theme = theme === "dark" ? "light" : "dark";
    setTheme(n);
    try {
      window.localStorage.setItem(THEME_KEY, n);
    } catch {
      // The choice just won't be remembered.
    }
  }

  if (session !== "authenticated") return null;

  return (
    <div className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}>
      <div className="flex shrink-0 items-center justify-between gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={backHref} aria-label={backLabel} title={backLabel} className={cn(iconButton, "shrink-0")}>
            <Ico name="back" />
          </Link>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">{title}</h1>
            {sub && <p className="m-0 truncate text-[12px] text-muted">{sub}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {right}
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className={iconButton}>
            <Ico name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
