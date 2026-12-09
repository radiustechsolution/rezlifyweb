"use client";

import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { marketHref, studioHref } from "@/lib/studio-host";
import { Ico } from "../website/builder/icons";
import { useStudioTheme } from "./useStudioTheme";

const THINGS = [
  ["globe", "Websites", "Pick a design, answer a few questions and go live."],
  ["picture", "Galleries", "Share photos with clients on a private link."],
  ["bag", "Orders and earnings", "See what is sold and what you are owed."],
  ["video", "Video meetings", "Meet your clients face to face."],
] as const;

/**
 * Sign in, create an account, reset a password and confirm an email, all inside the Studio's own look.
 * It is the same Rezlify account as on rezlify.com.
 */
export function StudioAuthFrame({ children }: { children: React.ReactNode }) {
  const [theme, toggleTheme] = useStudioTheme();

  return (
    <div className={cn("flex min-h-dvh flex-col bg-sand text-ink", theme === "dark" && "builder-dark")}>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href={studioHref("/studio")} className="flex items-center gap-2" aria-label="Rezlify Studio">
          <LogoMark tone={theme === "dark" ? "dark" : "light"} className="size-7" title="Rezlify" />
          <span className="text-[17px] font-extrabold tracking-[-0.02em]">Studio</span>
        </Link>
        <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className="flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-card">
          <Ico name={theme === "dark" ? "sun" : "moon"} />
        </button>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 pb-10 pt-2 sm:px-6 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
        <aside className="hidden lg:block">
          <h2 className="m-0 max-w-md text-[40px] font-extrabold leading-[1.05] tracking-[-0.03em]">Everything for your business, in one place.</h2>
          <p className="m-0 mt-3 max-w-md text-[15px] text-muted">One Rezlify account gives you all of this.</p>
          <ul className="m-0 mt-8 grid max-w-md list-none gap-4 p-0">
            {THINGS.map(([icon, title, text]) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand-50 text-brand-500"><Ico name={icon} className="size-5" /></span>
                <span>
                  <span className="block text-[15px] font-extrabold">{title}</span>
                  <span className="block text-[13px] text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="w-full">{children}</div>
      </div>

      <footer className="px-4 pb-6 text-center text-[12px] text-muted">
        Rezlify Studio is part of <a href={marketHref("/")} className="font-semibold underline-offset-2 hover:underline">Rezlify</a>.
      </footer>
    </div>
  );
}
