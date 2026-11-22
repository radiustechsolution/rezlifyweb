"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookingMoney } from "@/components/bookings/BookingMoney";
import { MeetingMenu } from "@/components/meetings/MeetingMenu";
import { statusLabel, type Booking, type BookingStatus } from "@/lib/bookings";
import type { ChatBooking, ChatMessage } from "@/lib/chat";
import { meetingPath, meetingUrl } from "@/lib/meetings";
import { cn } from "@/lib/utils";

/**
 * Project chats (a booking between a customer and an artisan or professional):
 *   ProjectBar     under the chat header: the job, its status and price, Send quote / Pay, Video meeting
 *   BookingSheet   the booking itself (quote form, terms, payment), without leaving the chat
 *   QuoteCard, MeetingCard, BookingNote   cards in the thread
 */

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const dayTime = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const ic = {
  job: "M9 6V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8ZM4 12h16",
  quote: "M7 3h7l5 5v13H7V3ZM14 3v5h5M10 13h6M10 17h4",
  video: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  close: "M6 6l12 12M18 6 6 18",
  shield: "M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z",
};

/* --------------------------------- the bar --------------------------------- */

export function ProjectBar({ booking, onOpen }: { booking: ChatBooking; onOpen: () => void }) {
  const artisan = booking.viewer === "artisan";
  const label = statusLabel[booking.status as BookingStatus] ?? { text: booking.status, tone: "off" as const };
  const live = !["declined", "cancelled", "expired", "completed", "refunded"].includes(booking.status);
  // The one money step that fits this moment.
  const action = artisan
    ? ["requested", "accepted"].includes(booking.status)
      ? "Send quote"
      : booking.status === "quoted"
        ? "Change quote"
        : "View job"
    : booking.status === "quoted"
      ? `Pay ${booking.quote ? naira(booking.quote) : ""}`.trim()
      : "View job";

  return (
    <div className="border-t border-line bg-paper px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" onClick={onOpen} className="flex min-w-[13rem] flex-1 items-center gap-3 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-card text-ink-3 ring-1 ring-line">
            <Icon d={ic.job} className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold">{booking.trade}</span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                  label.tone === "good" ? "bg-primary-soft text-brand-700" : label.tone === "wait" ? "bg-amber-100 text-amber-900" : "bg-sand text-muted",
                )}
              >
                {label.text}
              </span>
            </span>
            <span className="block truncate text-xs text-muted">
              {booking.reference}
              {booking.quote ? ` · Quote ${naira(booking.quote)}` : " · No quote yet"}
            </span>
          </span>
        </button>

        {/* Phones: the buttons get their own row under the job. */}
        <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
          <button
            type="button"
            onClick={onOpen}
            className={cn(
              "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-semibold sm:flex-none",
              action.startsWith("Send") || action.startsWith("Pay") ? "bg-ink text-white" : "border border-line-strong bg-card hover:border-ink/30",
            )}
          >
            <Icon d={ic.quote} />
            {action}
          </button>
          {live ? <MeetingMenu bookingId={booking.id} align="right" className="h-9 px-3 text-[13px]" /> : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ the booking sheet ------------------------------ */

/** The booking (quote form, terms, payment, hand-over), opened over the chat. */
export function BookingSheet({ bookingId, onClose, onChanged }: { bookingId: string; onClose: () => void; onChanged: () => void }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      const body = (await res.json().catch(() => ({}))) as { data?: Booking; message?: string };
      if (!res.ok || !body.data) throw new Error(body.message ?? "We couldn't open this job.");
      setBooking(body.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't open this job.");
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-stretch sm:justify-end" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="The job"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[24px] bg-card shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:max-h-none sm:max-w-lg sm:rounded-none sm:rounded-l-[24px]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold">{booking ? booking.trade.name : "The job"}</h2>
            {booking ? (
              <p className="text-xs text-muted">
                {booking.reference} · {statusLabel[booking.status].text}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <Icon d={ic.close} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          {notice ? <p className="mx-5 mt-4 rounded-xl bg-primary-soft px-3.5 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
          {error ? <p className="px-5 py-6 text-sm text-danger-600">{error}</p> : null}
          {!booking && !error ? <p className="px-5 py-6 text-sm text-muted">Loading…</p> : null}
          {booking ? (
            <>
              <div className="space-y-2 px-5 py-4 text-sm">
                {booking.details.map((d) => (
                  <p key={d.key}>
                    <span className="text-xs text-muted">{d.label}: </span>
                    <span className="font-medium">{d.value}</span>
                  </p>
                ))}
                {booking.note ? <p className="whitespace-pre-line text-ink-3">{booking.note}</p> : null}
              </div>
              <BookingMoney
                booking={booking}
                onUpdated={(next, message) => {
                  setBooking(next);
                  setNotice(message);
                  onChanged();
                }}
              />
              <div className="border-t border-line px-5 py-4">
                <Link
                  href={`/account/bookings?${booking.viewer === "customer" ? "tab=mine&" : ""}booking=${booking.id}`}
                  className="text-sm font-semibold text-ink underline-offset-4 hover:underline"
                >
                  Open in Bookings
                </Link>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- cards ---------------------------------- */

/** A quote sent in the chat. Tapping it opens the job to see the terms and pay. */
export function QuoteCard({
  m,
  viewer,
  current,
  payable,
  onOpen,
}: {
  m: ChatMessage;
  viewer: ChatBooking["viewer"] | undefined;
  /** The newest quote (older ones were replaced by a new one). */
  current: boolean;
  /** Waiting to be paid. */
  payable: boolean;
  onOpen: () => void;
}) {
  const q = m.quote!;
  const amount = viewer === "customer" ? q.customerTotal || q.total : q.total;

  return (
    <div className={cn("flex", m.isMine ? "justify-end" : "justify-start")}>
      <button
        type="button"
        onClick={onOpen}
        className={cn("w-[min(20rem,85%)] rounded-2xl bg-card p-4 text-left ring-1 transition-shadow hover:shadow-[var(--shadow-card)]", current ? "ring-line-strong" : "opacity-70 ring-line")}
      >
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted">
          <Icon d={ic.quote} className="h-3.5 w-3.5" />
          {m.isMine ? "Your quote" : "Quote"}
          {!current ? <span className="rounded bg-sand px-1.5 py-px normal-case tracking-normal">Replaced</span> : null}
        </span>
        <span className="mt-1.5 block text-2xl font-extrabold tracking-tight">{naira(amount)}</span>
        <span className="mt-0.5 block text-xs text-muted">
          {q.lines > 1 ? `${q.lines} items` : "1 item"}
          {q.dueOn ? ` · Ready by ${day.format(new Date(`${q.dueOn}T00:00:00Z`))}` : ""}
        </span>
        <span className={cn("mt-3 flex h-9 items-center justify-center rounded-[10px] text-[13px] font-semibold", viewer === "customer" && current && payable ? "bg-ink text-white" : "bg-sand text-ink")}>
          {viewer === "customer" && current && payable ? "See the terms and pay" : "View quote"}
        </span>
      </button>
    </div>
  );
}

/** A video meeting: join now, starting soon, or the day and time. */
export function MeetingCard({ m }: { m: ChatMessage }) {
  const mt = m.meeting!;
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  // Keep "Starting in 12 min" / "Join now" current.
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const at = mt.scheduledFor ? new Date(mt.scheduledFor).getTime() : null;
  const minutes = at ? Math.round((at - now) / 60_000) : null;
  const sent = new Date(m.createdAt).getTime();
  // Instant meetings wait 30 minutes for people; scheduled ones can be used for a day after.
  const over = at ? now > at + 24 * 3600_000 : now > sent + 30 * 60_000;
  const joinable = !over && (at === null || (minutes !== null && minutes <= 10));
  const when = at === null ? "Now" : minutes !== null && minutes > 0 && minutes <= 60 ? `Starts in ${minutes} min` : dayTime.format(new Date(at));

  async function copy() {
    try {
      await navigator.clipboard.writeText(mt.url ?? meetingUrl(mt.code));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the link is on the button anyway */
    }
  }

  return (
    <div className={cn("flex", m.isMine ? "justify-end" : "justify-start")}>
      <div className="w-[min(20rem,85%)] rounded-2xl bg-card p-4 ring-1 ring-line">
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted">
          <Icon d={ic.video} className="h-3.5 w-3.5" />
          Video meeting
        </span>
        <span className="mt-1.5 block font-bold">{mt.title ?? "Video meeting"}</span>
        <span className={cn("mt-0.5 block text-sm", joinable && !over ? "font-semibold text-brand-700" : "text-muted")}>{over ? "This meeting has passed" : when}</span>
        {!over ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => window.location.assign(meetingPath(mt.code))}
              className={cn("flex h-9 flex-1 items-center justify-center rounded-[10px] text-[13px] font-semibold", joinable ? "bg-brand-500 text-white hover:bg-brand-600" : "bg-sand text-ink hover:bg-line")}
            >
              {joinable ? "Join now" : "Open"}
            </button>
            <button type="button" onClick={() => void copy()} className="h-9 rounded-[10px] px-3 text-[13px] font-semibold text-ink-3 ring-1 ring-line hover:bg-sand">
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** "Paid ₦…", "Chat about … request": a centred note, like the Buy now ones. */
export function BookingNote({ m, onOpen }: { m: ChatMessage; onOpen: () => void }) {
  return (
    <div className="flex justify-center px-2">
      <button type="button" onClick={onOpen} className="block max-w-sm rounded-2xl bg-card px-4 py-3 text-center ring-1 ring-line transition-colors hover:bg-paper">
        <span className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
          <Icon d={ic.shield} className="h-3.5 w-3.5 text-brand-500" />
          {m.booking?.event === "paid" ? "Paid, money held" : "Job chat"}
        </span>
        <span className="mt-1 block text-xs leading-relaxed text-ink-3">{m.body}</span>
      </button>
    </div>
  );
}
