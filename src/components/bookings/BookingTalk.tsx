"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MeetingMenu } from "@/components/meetings/MeetingMenu";
import type { Booking } from "@/lib/bookings";
import { cn } from "@/lib/utils";

/**
 * Talk it through before agreeing: the booking's chat and a video meeting (now or scheduled).
 * For the artisan, opening the chat on a new request answers it.
 */
export function BookingTalk({ booking: b }: { booking: Booking }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!b.can.discuss && !b.can.meet) return null;

  const artisanView = b.viewer === "artisan";
  const isNew = artisanView && b.status === "requested";
  const label = b.conversationId ? "Open chat" : isNew ? "Discuss" : artisanView ? `Message ${firstName(b.customer.name)}` : `Message ${b.shop.name}`;

  async function discuss() {
    if (b.conversationId) {
      router.push(`/messages/${b.conversationId}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/bookings/${b.id}/discuss`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: "{}" });
      const data = (await res.json().catch(() => ({}))) as { conversationId?: number; message?: string };
      if (!res.ok || !data.conversationId) throw new Error(data.message ?? "We couldn't open the chat. Please try again.");
      router.push(`/messages/${data.conversationId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't open the chat. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-line px-4 py-4 text-sm sm:px-5">
      {isNew ? (
        <p className="mb-3 text-muted">
          Talk it through first in the chat or a video meeting, or send your quote straight away. Either one answers the request.
        </p>
      ) : null}
      <div className="flex flex-wrap items-start gap-2">
        {b.can.discuss ? (
          <button
            type="button"
            onClick={() => void discuss()}
            disabled={busy}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-sm font-semibold disabled:opacity-60",
              isNew ? "bg-ink text-white" : "border border-line-strong bg-card hover:border-ink/30",
            )}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" />
            </svg>
            {busy ? "Opening…" : label}
          </button>
        ) : null}
        {b.can.meet ? <MeetingMenu bookingId={b.id} /> : null}
      </div>
      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
    </div>
  );
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
