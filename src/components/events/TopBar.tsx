"use client";

import { useState } from "react";
import { shareLink, type EventView } from "@/lib/events";
import type { Paint } from "./EventDesigns";

/** Stays at the top of a guest's page: whose it is, sharing it, and the way to register. */
export function TopBar({ event, p, width, action, onAction, path, home }: { event: EventView; p: Paint; width: string; action: string | null; onAction: () => void; path?: string; home?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(path ?? shareLink(event), window.location.origin).toString();
    if (navigator.share) {
      await navigator.share({ title: event.title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl -mx-3 -mt-4 mb-4 border-b px-3 lg:-mt-10 lg:mb-10" style={{ background: `color-mix(in srgb, ${p.dark ? p.page : "#f6f6f7"} 72%, transparent)`, color: p.ink, borderColor: p.line }}>
      <div className={`mx-auto flex h-16 items-center gap-2.5 ${width}`}>
        {event.logoUrl && <img src={event.logoUrl} alt="" className="h-9 w-auto max-w-24 shrink-0 rounded-[8px] object-contain" />}
        <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{home ? <a href={home} className="text-inherit no-underline">{event.title}</a> : event.title}</span>
        <button type="button" onClick={() => void share()} aria-label="Share this page" className="flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold" style={{ borderColor: p.line }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
          <span role="status" className={copied ? "" : "max-[429px]:sr-only"}>{copied ? "Copied" : "Share"}</span>
        </button>
        {action && <button type="button" onClick={onAction} className="h-10 shrink-0 rounded-full px-4 text-[13px] font-extrabold" style={{ background: p.accent, color: p.onAccent }}>{action}</button>}
      </div>
    </header>
  );
}
