"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A draft's preview: a slim bar at the top saying who can see it, and a small badge that stays in
 * the corner while scrolling. On a shared link both say when it stops working, counting down.
 *   owner     signed in: their own draft (the live page, if any, shows the approved version)
 *   shared    opened with a 15-minute preview link
 *   review    opened by staff: the version waiting for review
 */
export function PreviewBar({ who, isLive, builderUrl, expiresAt = null }: { who: "owner" | "shared" | "review"; isLive: boolean; builderUrl: string; expiresAt?: string | null }) {
  const ends = who !== "owner" && expiresAt ? new Date(expiresAt) : null;
  const [now, setNow] = useState<number | null>(null);

  // Ticks every second (only on a shared link); starts after loading so server and phone agree.
  useEffect(() => {
    if (!ends) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the end time never changes on a page
  }, [expiresAt]);

  const left = ends && now !== null ? Math.max(0, ends.getTime() - now) : null;
  const ended = left === 0;
  const at = ends ? ends.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", hour12: true }) : null;
  const countdown = left !== null ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}` : null;

  const text =
    who === "review"
      ? ended
        ? "This review link has ended. Open the page again from the admin."
        : `Staff review: the version waiting for approval${isLive ? " (visitors still see the live one)" : ""}. Link works until ${at ?? "the hour is up"}.`
      : who === "shared"
      ? ended
        ? "This preview link has ended. Ask the owner for a new one."
        : `Preview: this page isn't published yet. The link stops working${at ? ` at ${at}` : " in 15 minutes"}.`
      : isLive
        ? "You're seeing your latest draft. Visitors see the approved version until we check your changes."
        : "Preview: only you can see this. Send it for review in your builder; once approved and paid, it goes live.";

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#141917] px-4 py-2 text-center text-xs font-medium text-white">
        <span className="inline-flex items-center gap-1.5">
          <span className={cn("h-1.5 w-1.5 rounded-full", ended ? "bg-red-400" : "bg-amber-400")} aria-hidden />
          {text}
        </span>
        {who === "owner" ? (
          <a href={builderUrl} className="font-semibold underline underline-offset-2">
            Open builder
          </a>
        ) : null}
      </div>

      {/* Stays in view while scrolling (bottom left; WhatsApp sits bottom right). */}
      <div
        role="status"
        className={cn(
          "fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-white shadow-lg ring-1 ring-white/10 backdrop-blur",
          ended ? "bg-red-600/95" : "bg-[#141917]/90",
        )}
      >
        <span className={cn("h-2 w-2 rounded-full", ended ? "bg-white" : "animate-pulse bg-amber-400")} aria-hidden />
        {who === "owner" ? (
          "Draft preview"
        ) : ended ? (
          "Preview ended"
        ) : (
          <span>
            {who === "review" ? "Review" : "Preview"}{at ? ` · ends ${at}` : ""}
            {countdown ? <span className="ml-1.5 tabular-nums text-white/70">({countdown})</span> : null}
          </span>
        )}
      </div>
    </>
  );
}
