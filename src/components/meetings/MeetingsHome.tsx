"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ParticleField } from "@/components/home/ParticleField";
import {
  cancelMeeting,
  fetchToday,
  fetchUpcoming,
  MeetingError,
  meetingUrl,
  planMeeting,
  startMeeting,
  type MeetingInfo,
  type MeetingToday,
} from "@/lib/meetings";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

const time = new Intl.DateTimeFormat("en-NG", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});
const dayTime = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});
const lagosDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(d);

function Svg({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const ic = {
  newMeeting: "M3 7h12v10H3zM15 10l6-3v10l-6-3M9 9.5v5M6.5 12h5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  plus: "M12 5v14M5 12h14",
  calendar: "M4 6h16v14H4zM8 3.5v4M16 3.5v4M4 10h16",
  keyboard: "M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8",
  close: "M6 6l12 12M18 6 6 18",
};

/**
 * /meet, kept simple: a "New meeting" button (start now, a link for later, or schedule), a box to
 * join with a code, and today's scheduled meetings.
 */
export function MeetingsHome() {
  const session = useSessionStatus();
  const router = useRouter();
  const [today, setToday] = useState<MeetingToday | null>(null);
  const [upcoming, setUpcoming] = useState<MeetingInfo[] | null>(null);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<
    "schedule" | { made: MeetingInfo } | null
  >(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  function load() {
    void fetchToday()
      .then(setToday)
      .catch(() => undefined);
    void fetchUpcoming()
      .then(setUpcoming)
      .catch(() => setUpcoming([]));
  }

  useEffect(() => {
    if (session === "guest")
      window.location.replace(`/login?next=${encodeURIComponent("/meet")}`);
    if (session === "authenticated") load();
  }, [session]);

  // Close the menu on an outside tap.
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) =>
      !menuRef.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  async function instant() {
    setMenu(false);
    setBusy(true);
    setError("");
    try {
      const res = await startMeeting({});
      // Show the link first, so it can be copied and sent before going in.
      setDialog({ made: res.data });
      setBusy(false);
      load();
    } catch (e) {
      setError(
        e instanceof MeetingError
          ? e.message
          : "We couldn't start a meeting. Please try again.",
      );
      setBusy(false);
    }
  }

  async function later() {
    setMenu(false);
    setError("");
    try {
      const res = await planMeeting({});
      setDialog({ made: res.data });
      load();
    } catch (e) {
      setError(
        e instanceof MeetingError
          ? e.message
          : "We couldn't make a link. Please try again.",
      );
    }
  }

  const typed = code
    .trim()
    .replace(/^.*\/meet\//, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();
  const todayKey = lagosDay(new Date());
  const scheduledToday = (upcoming ?? []).filter(
    (m) =>
      m.kind === "scheduled" &&
      m.scheduledFor &&
      lagosDay(new Date(m.scheduledFor)) === todayKey,
  );
  const laterOnes = (upcoming ?? []).filter((m) => !scheduledToday.includes(m));
  const open = today?.open ?? null;

  return (
    <section className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden bg-card px-4 py-12 sm:py-20">
      {/* Background: soft green glows, a faint grid and the moving particles */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -right-32 -top-40 h-[520px] w-[680px] rounded-full bg-[radial-gradient(closest-side,var(--color-brand-100),transparent)]" />
        <div className="absolute -bottom-48 -left-32 h-[460px] w-[620px] rounded-full bg-[radial-gradient(closest-side,var(--color-brand-50),transparent)]" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgb(5 79 49 / 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgb(5 79 49 / 0.07) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            maskImage:
              "radial-gradient(ellipse 70% 60% at 50% 40%, #000 20%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 60% at 50% 40%, #000 20%, transparent 75%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            maskImage:
              "radial-gradient(ellipse 38% 45% at 50% 42%, rgb(0 0 0 / 0.1), #000 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 38% 45% at 50% 42%, rgb(0 0 0 / 0.1), #000 80%)",
          }}
        >
          {/* Faded, so it stays in the background */}
          <div className="absolute inset-0 opacity-45">
            <ParticleField colorVar="--color-brand-500" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <h1 className="mt-4 text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
          {scheduledToday.length
            ? "Your meetings today"
            : "No meetings scheduled for today"}
        </h1>
        <p className="mt-3 max-w-md text-[15px] text-muted">
          {scheduledToday.length
            ? "Share the link with the people you're meeting, then join on time."
            : "Start one now, make a link for later, or schedule one."}
          {today
            ? ` You have ${today.minutesLeft} of ${today.minutesPerDay} minutes left today.`
            : ""}
        </p>

        {/* Your meeting that's already open */}
        {open ? <OpenMeeting m={open} /> : null}

        {/* New meeting + join with a code */}
        <div className="mt-7 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              disabled={busy || today?.on === false}
              aria-expanded={menu}
              className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-brand-500 px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(5_79_49/0.7)] transition-colors hover:bg-brand-600 disabled:opacity-60 sm:w-auto"
            >
              <Svg d={ic.newMeeting} />
              {busy ? "Starting…" : "New meeting"}
            </button>
            {menu ? (
              <div
                role="menu"
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 min-w-[270px] overflow-hidden rounded-2xl border border-line bg-card py-2 text-left shadow-[0_24px_50px_-20px_rgb(11_15_14/0.35)] sm:right-auto"
              >
                <MenuItem d={ic.link} onClick={() => void later()}>
                  Create a meeting for later
                </MenuItem>
                <MenuItem
                  d={ic.plus}
                  onClick={() => void instant()}
                  disabled={today ? !today.canStart : false}
                >
                  Start an instant meeting
                </MenuItem>
                <MenuItem
                  d={ic.calendar}
                  onClick={() => {
                    setMenu(false);
                    setDialog("schedule");
                  }}
                >
                  Schedule a meeting
                </MenuItem>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.length >= 6) router.push(`/meet/${typed}`);
            }}
            className="flex items-center gap-2"
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Enter a code or link</span>
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
                <Svg d={ic.keyboard} />
              </span>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter a code or link"
                className="h-12 w-full rounded-full border border-line-strong bg-card pl-11 pr-4 text-[15px] focus:border-ink/40 focus:outline-none sm:w-64"
              />
            </label>
            <button
              type="submit"
              disabled={typed.length < 6}
              className="h-12 shrink-0 rounded-full px-4 text-[15px] font-semibold text-brand-700 disabled:text-subtle"
            >
              Join
            </button>
          </form>
        </div>
        {error ? (
          <p className="mt-3 text-sm font-medium text-danger-600">{error}</p>
        ) : null}

        {/* Today's scheduled meetings, then links made for later */}
        {upcoming && upcoming.length ? (
          <div className="mt-10 w-full space-y-2 text-left">
            {[...scheduledToday, ...laterOnes].map((m) => (
              <PlannedRow
                key={m.code}
                m={m}
                isToday={scheduledToday.includes(m)}
                onCancelled={load}
              />
            ))}
          </div>
        ) : null}

        <p className="mt-10 text-xs text-muted">
          Up to {today?.maxPeople ?? 4} people. Share your screen and record
          from a computer; show photos from a phone.
        </p>
      </div>

      {dialog === "schedule" ? (
        <ScheduleDialog
          onClose={() => setDialog(null)}
          onMade={(m) => {
            setDialog({ made: m });
            load();
          }}
        />
      ) : dialog ? (
        <MadeDialog m={dialog.made} onClose={() => setDialog(null)} />
      ) : null}
    </section>
  );
}

/** Your meeting that's already open: go back in, or copy its link. */
function OpenMeeting({ m }: { m: MeetingInfo }) {
  const { copied, copy } = useCopy();
  return (
    <div className="mt-5 inline-flex max-w-full items-center gap-1 rounded-full bg-ink p-1 pl-4 text-sm font-semibold text-white">
      <span
        className={cn(
          "h-2 w-2 shrink-0 rounded-full",
          m.status === "live" ? "animate-pulse bg-emerald-400" : "bg-amber-400",
        )}
        aria-hidden
      />
      <a href={`/meet/${m.code}`} className="truncate px-2 hover:underline">
        {m.status === "live"
          ? "Your meeting is on now"
          : "Your meeting is waiting for people"}
      </a>
      <button
        type="button"
        onClick={() => void copy(meetingUrl(m.code))}
        className="h-8 shrink-0 rounded-full bg-white/10 px-3 text-xs hover:bg-white/20"
      >
        {copied ? "Copied" : "Copy link"}
      </button>
      <a
        href={`/meet/${m.code}`}
        className="inline-flex h-8 shrink-0 items-center rounded-full bg-white px-3 text-xs text-ink"
      >
        Go in
      </a>
    </div>
  );
}

function MenuItem({
  d,
  onClick,
  disabled,
  children,
}: {
  d: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-ink transition-colors hover:bg-sand disabled:opacity-40"
    >
      <Svg d={d} className="h-5 w-5 text-ink-3" />
      {children}
    </button>
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  return {
    copied,
    copy: async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        /* not allowed */
      }
    },
  };
}

const whatsapp = (m: MeetingInfo) =>
  `https://wa.me/?text=${encodeURIComponent(`${m.title ? `${m.title}\n` : ""}${m.scheduledFor ? `${dayTime.format(new Date(m.scheduledFor))}\n` : ""}Join my video meeting on Rezlify: ${meetingUrl(m.code)}`)}`;

/** "Add to Google Calendar" for a scheduled meeting (40 minutes in the calendar). */
function googleCalendar(m: MeetingInfo): string {
  const start = new Date(m.scheduledFor!);
  const end = new Date(start.getTime() + 40 * 60_000);
  const f = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: m.title ?? "Rezlify meeting",
    dates: `${f(start)}/${f(end)}`,
    details: `Join on Rezlify: ${meetingUrl(m.code)}`,
    location: meetingUrl(m.code),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function PlannedRow({
  m,
  isToday,
  onCancelled,
}: {
  m: MeetingInfo;
  isToday: boolean;
  onCancelled: () => void;
}) {
  const { copied, copy } = useCopy();
  const at = m.scheduledFor ? new Date(m.scheduledFor) : null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card/90 px-4 py-3 backdrop-blur">
      <span
        className={cn(
          "flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-center",
          isToday ? "bg-primary-soft text-brand-700" : "bg-sand text-ink-3",
        )}
      >
        {at ? (
          <>
            <span className="text-[13px] font-extrabold leading-none">
              {time.format(at).replace(" ", "")}
            </span>
            {!isToday ? (
              <span className="mt-0.5 text-[10px] font-semibold">
                {new Intl.DateTimeFormat("en-NG", {
                  day: "numeric",
                  month: "short",
                  timeZone: "Africa/Lagos",
                }).format(at)}
              </span>
            ) : null}
          </>
        ) : (
          <Svg d={ic.link} className="h-5 w-5" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {m.title ?? (m.kind === "later" ? "Meeting link" : "Meeting")}
        </span>
        <span className="block truncate text-xs text-muted">
          {m.kind === "later"
            ? `Use any time · rezlify.com/meet/${m.code}`
            : `rezlify.com/meet/${m.code}`}
        </span>
      </span>
      <button
        type="button"
        onClick={() => void copy(meetingUrl(m.code))}
        className="hidden h-9 shrink-0 rounded-full px-3 text-xs font-semibold text-ink-3 hover:bg-sand sm:inline-flex sm:items-center"
      >
        {copied ? "Copied" : "Copy link"}
      </button>
      {/* Phones: the share sheet (WhatsApp, SMS…), or copy if there isn't one */}
      <button
        type="button"
        onClick={() => {
          const url = meetingUrl(m.code);
          if (navigator.share)
            void navigator
              .share({
                title: m.title ?? "Rezlify meeting",
                text: "Join my video meeting on Rezlify",
                url,
              })
              .catch(() => undefined);
          else void copy(url);
        }}
        aria-label="Share the link"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-sand sm:hidden"
      >
        <Svg
          d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"
          className="h-[18px] w-[18px]"
        />
      </button>
      <a
        href={`/meet/${m.code}`}
        className="inline-flex h-9 shrink-0 items-center rounded-full bg-ink px-4 text-xs font-semibold text-white"
      >
        Start
      </a>
      <button
        type="button"
        onClick={() => {
          if (
            window.confirm("Cancel this meeting? The link will stop working.")
          )
            void cancelMeeting(m.code).then(onCancelled);
        }}
        aria-label="Cancel this meeting"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
      >
        <Svg d={ic.close} className="h-4 w-4" />
      </button>
    </div>
  );
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-t-[24px] bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
          >
            <Svg d={ic.close} className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ScheduleDialog({
  onClose,
  onMade,
}: {
  onClose: () => void;
  onMade: (m: MeetingInfo) => void;
}) {
  const tomorrow = lagosDay(new Date(Date.now() + 86_400_000));
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(tomorrow);
  const [at, setAt] = useState("10:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field =
    "h-12 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";

  async function save() {
    setBusy(true);
    setError("");
    try {
      const res = await planMeeting({
        title: title.trim() || undefined,
        scheduled_for: `${date}T${at}`,
      });
      onMade(res.data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "We couldn't schedule it. Please try again.",
      );
      setBusy(false);
    }
  }

  return (
    <Dialog title="Schedule a meeting" onClose={onClose}>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">
            What&apos;s it about?
          </span>
          <input
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Logo review with Sweet Crumbs"
            className={field}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Day</span>
            <input
              type="date"
              value={date}
              min={lagosDay(new Date())}
              onChange={(e) => setDate(e.target.value)}
              className={field}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Time</span>
            <input
              type="time"
              value={at}
              onChange={(e) => setAt(e.target.value)}
              className={field}
            />
          </label>
        </div>
        {error ? (
          <p className="text-sm font-medium text-danger-600">{error}</p>
        ) : null}
        <button
          type="button"
          disabled={busy || !date || !at}
          onClick={() => void save()}
          className="h-12 w-full rounded-full bg-brand-500 text-[15px] font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {busy ? "Scheduling…" : "Schedule"}
        </button>
      </div>
    </Dialog>
  );
}

function MadeDialog({ m, onClose }: { m: MeetingInfo; onClose: () => void }) {
  const { copied, copy } = useCopy();
  return (
    <Dialog
      title={
        m.kind === "scheduled"
          ? "Meeting scheduled"
          : m.kind === "instant"
            ? "Your meeting is ready"
            : "Here's your meeting link"
      }
      onClose={onClose}
    >
      <p className="mt-1 text-sm text-muted">
        {m.kind === "scheduled" && m.scheduledFor
          ? `${dayTime.format(new Date(m.scheduledFor))}. Send the link to the people you're meeting.`
          : m.kind === "instant"
            ? "Send this link to the people you want to meet, then join. Your time starts when someone joins."
            : "Copy this link and send it to the people you want to meet. Save it so you can use it later, too."}
      </p>
      <button
        type="button"
        onClick={() => void copy(meetingUrl(m.code))}
        className="mt-4 flex h-12 w-full items-center justify-between gap-3 rounded-[12px] bg-sand px-4 text-left text-[15px] hover:bg-line"
      >
        <span className="truncate font-medium">
          {meetingUrl(m.code).replace(/^https?:\/\//, "")}
        </span>
        <span className="shrink-0 text-sm font-semibold text-brand-700">
          {copied ? "Copied" : "Copy"}
        </span>
      </button>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <a
          href={whatsapp(m)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong text-sm font-semibold hover:bg-sand"
        >
          Send on WhatsApp
        </a>
        {m.kind === "scheduled" && m.scheduledFor ? (
          <a
            href={googleCalendar(m)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong text-sm font-semibold hover:bg-sand"
          >
            Add to Google Calendar
          </a>
        ) : (
          <a
            href={`/meet/${m.code}`}
            className="inline-flex h-11 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white hover:bg-brand-600"
          >
            {m.kind === "instant" ? "Join now" : "Start it now"}
          </a>
        )}
      </div>
    </Dialog>
  );
}
