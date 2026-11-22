"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MeetingError, meetingPath, meetingsAvailable, startMeeting } from "@/lib/meetings";
import { cn } from "@/lib/utils";

/**
 * "Video meeting": starts one (or goes back to the one you have open) and opens the room.
 * Used on bookings and on the Meetings page.
 */
export function StartMeeting({ bookingId, title, className, label = "Video meeting" }: { bookingId?: string; title?: string; className?: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (typeof window !== "undefined" && !meetingsAvailable()) return null;

  async function go() {
    setBusy(true);
    setError("");
    try {
      const res = await startMeeting({ booking_id: bookingId, title: title?.trim() || undefined });
      // On the live site the room is on meet.rezlify.com, so this is a full page change.
      const to = meetingPath(res.data.code);
      if (to.startsWith("http")) window.location.assign(to);
      else router.push(to);
    } catch (e) {
      setError(e instanceof MeetingError ? e.message : "We couldn't start a meeting. Please try again.");
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={() => void go()}
        disabled={busy}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30 disabled:opacity-60",
          className,
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" />
        </svg>
        {busy ? "Starting…" : label}
      </button>
      {error ? <span className="mt-1.5 max-w-xs text-xs text-danger-600">{error}</span> : null}
    </span>
  );
}
