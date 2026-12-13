"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { DEFAULT_COVER, type CoverSpec } from "@/lib/book-cover";
import { Ico } from "../builder/icons";
import { CoverEditor } from "./CoverEditor";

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

const iconButton = "flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";

/** The page around the cover designer. */
export function CoverStudio() {
  const session = useSessionStatus();
  const [theme, setTheme] = useState<Theme>(startTheme);
  const [spec, setSpec] = useState<CoverSpec>(DEFAULT_COVER);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // The choice just won't be remembered.
    }
  }

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/account/website/books/cover")}`);
  }, [session]);

  if (session !== "authenticated") return null;

  return (
    <div className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}>
      <div className="flex shrink-0 items-center justify-between gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/studio" aria-label="Back to Studio" title="Back to Studio" className={cn(iconButton, "shrink-0")}>
            <Ico name="back" />
          </Link>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">Book cover designer</h1>
            <p className="m-0 truncate text-[12px] text-muted">Your design is not saved yet. Saving arrives with the book builder.</p>
          </div>
        </div>
        <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className={iconButton}>
          <Ico name={theme === "dark" ? "sun" : "moon"} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-5xl">
          <CoverEditor value={spec} onChange={setSpec} />
        </div>
      </div>
    </div>
  );
}
