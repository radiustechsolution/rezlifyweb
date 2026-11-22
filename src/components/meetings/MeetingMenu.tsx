"use client";

import { useEffect, useRef, useState } from "react";
import { MeetingError, meetingPath, meetingsAvailable, planMeeting, startMeeting, type MeetingInfo } from "@/lib/meetings";
import { cn } from "@/lib/utils";

const lagosDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(d);
const dayTime = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

function Icon({ d, className = "h-[18px] w-[18px]" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const ic = {
  video: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  bolt: "M13 3 5 13h6l-1 8 8-10h-6l1-8Z",
  calendar: "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  chevron: "m7 10 5 5 5-5",
  close: "M6 6l12 12M18 6 6 18",
};

/**
 * "Video meeting ▾": Start now, or Schedule for a day and time.
 * With a booking, the link goes into the booking's chat straight away (and a scheduled one is
 * emailed to the other person), and both get reminders.
 */
export function MeetingMenu({
  bookingId,
  className,
  align = "left",
  onScheduled,
}: {
  bookingId?: string;
  className?: string;
  align?: "left" | "right";
  onScheduled?: (m: MeetingInfo, message: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<"schedule" | { made: MeetingInfo; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Browsers without video calling (very old ones) don't see the button at all.
  useEffect(() => setReady(meetingsAvailable()), []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  if (!ready) return null;

  async function now() {
    setMenu(false);
    setBusy(true);
    setError("");
    try {
      const res = await startMeeting({ booking_id: bookingId });
      const to = meetingPath(res.data.code);
      // On the live site the room is on meet.rezlify.com: a full page change.
      window.location.assign(to);
    } catch (e) {
      setError(e instanceof MeetingError ? e.message : "We couldn't start a meeting. Please try again.");
      setBusy(false);
    }
  }

  return (
    <span className="relative inline-flex flex-col">
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          disabled={busy}
          aria-haspopup="menu"
          aria-expanded={menu}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30 disabled:opacity-60",
            className,
          )}
        >
          <Icon d={ic.video} />
          {busy ? "Starting…" : "Video meeting"}
          <Icon d={ic.chevron} className="h-4 w-4 text-muted" />
        </button>

        {menu ? (
          <div
            role="menu"
            className={cn(
              "absolute top-full z-30 mt-1.5 w-60 overflow-hidden rounded-2xl border border-line bg-card p-1.5 shadow-[0_18px_50px_-12px_rgb(0_0_0/0.25)]",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            <button type="button" role="menuitem" onClick={() => void now()} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sand">
              <Icon d={ic.bolt} className="mt-0.5 h-[18px] w-[18px] text-ink-3" />
              <span>
                <span className="block text-sm font-semibold">Start now</span>
                <span className="block text-xs text-muted">Opens the room{bookingId ? " and sends them the link in your chat" : ""}</span>
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false);
                setDialog("schedule");
              }}
              className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sand"
            >
              <Icon d={ic.calendar} className="mt-0.5 h-[18px] w-[18px] text-ink-3" />
              <span>
                <span className="block text-sm font-semibold">Schedule</span>
                <span className="block text-xs text-muted">Pick a day and time; we remind you both</span>
              </span>
            </button>
          </div>
        ) : null}
      </div>
      {error ? <span className="mt-1.5 max-w-xs text-xs text-danger-600">{error}</span> : null}

      {dialog === "schedule" ? (
        <ScheduleDialog
          bookingId={bookingId}
          onClose={() => setDialog(null)}
          onMade={(m, message) => {
            setDialog({ made: m, message });
            onScheduled?.(m, message);
          }}
        />
      ) : dialog ? (
        <Dialog title="Meeting scheduled" onClose={() => setDialog(null)}>
          <p className="mt-1 text-sm text-ink-3">{dialog.made.scheduledFor ? dayTime.format(new Date(dialog.made.scheduledFor)) : null}</p>
          <p className="mt-2 text-sm text-muted">{dialog.message}</p>
          <button type="button" onClick={() => setDialog(null)} className="mt-5 h-12 w-full rounded-full bg-ink text-[15px] font-semibold text-white">
            Done
          </button>
        </Dialog>
      ) : null}
    </span>
  );
}

function ScheduleDialog({ bookingId, onClose, onMade }: { bookingId?: string; onClose: () => void; onMade: (m: MeetingInfo, message: string) => void }) {
  const [date, setDate] = useState(lagosDay(new Date(Date.now() + 86_400_000)));
  const [at, setAt] = useState("10:00");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = "h-12 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";

  async function save() {
    setBusy(true);
    setError("");
    try {
      const res = await planMeeting({ title: title.trim() || undefined, scheduled_for: `${date}T${at}`, booking_id: bookingId });
      onMade(res.data, res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't schedule it. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog title="Schedule a video meeting" onClose={onClose}>
      <p className="mt-1 text-sm text-muted">
        {bookingId ? "They get the link in your chat and by email straight away. We remind you both 15 minutes before." : "We remind you 15 minutes before."}
      </p>
      <div className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Day</span>
            <input type="date" value={date} min={lagosDay(new Date())} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Time</span>
            <input type="time" value={at} onChange={(e) => setAt(e.target.value)} className={field} />
          </label>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">
            What&apos;s it about? <span className="font-normal text-muted">(optional)</span>
          </span>
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Go through the logo ideas" className={field} />
        </label>
        {error ? <p className="text-sm font-medium text-danger-600">{error}</p> : null}
        <button type="button" disabled={busy || !date || !at} onClick={() => void save()} className="h-12 w-full rounded-full bg-ink text-[15px] font-semibold text-white disabled:opacity-60">
          {busy ? "Scheduling…" : "Schedule and send the link"}
        </button>
      </div>
    </Dialog>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-t-[24px] bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <Icon d={ic.close} className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
