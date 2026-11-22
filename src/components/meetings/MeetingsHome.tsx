"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StartMeeting } from "@/components/meetings/StartMeeting";
import { fetchToday, meetingsAvailable, meetingUrl, type MeetingToday } from "@/lib/meetings";
import { useSessionStatus } from "@/lib/session";

/** /meet: start a meeting, go back to your open one, or join with a code. */
export function MeetingsHome() {
  const session = useSessionStatus();
  const [today, setToday] = useState<MeetingToday | null>(null);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/meet")}`);
    if (session === "authenticated") void fetchToday().then(setToday).catch(() => undefined);
  }, [session]);

  const typed = code.trim().replace(/^.*\/meet\//, "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Video meetings</h1>
      <p className="mt-1 text-sm text-muted">
        Talk face to face and share your screen, right here. {today ? `Up to ${today.maxPeople} people, ${today.minutesPerDay} minutes a day.` : null} Free.
      </p>

      {!meetingsAvailable() && typeof window !== "undefined" ? (
        <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Your browser can&apos;t do video meetings. Try the latest Chrome, Safari or Firefox.</p>
      ) : null}

      <section className="mt-6 rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
        <h2 className="font-extrabold">Start a meeting</h2>
        {!today ? (
          <p className="mt-2 text-sm text-muted">Loading…</p>
        ) : today.open ? (
          <div className="mt-2">
            <p className="text-sm text-ink-3">
              Your meeting is {today.open.status === "live" ? "on now" : "waiting for people"}. Share the link, or go back in.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/meet/${today.open.code}`} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
                Go back in
              </Link>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(meetingUrl(today.open!.code)).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  });
                }}
                className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold"
              >
                {copied ? "Link copied" : "Copy link"}
              </button>
            </div>
          </div>
        ) : today.canStart ? (
          <div className="mt-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                What&apos;s it about? <span className="font-normal text-muted">(optional)</span>
              </span>
              <input
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Logo review with Sweet Crumbs"
                className="h-12 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none"
              />
            </label>
            <div className="mt-3">
              <StartMeeting title={title} label="Start meeting" className="h-11 border-ink bg-ink px-5 text-white hover:bg-ink-3" />
            </div>
            <p className="mt-3 text-xs text-muted">
              You have <span className="font-semibold text-ink-3">{today.minutesLeft} of {today.minutesPerDay} minutes</span> of meetings left today. Time only counts once
              someone joins, and a meeting that ends early leaves the rest for another.
            </p>
          </div>
        ) : (
          <p className="mt-2 rounded-xl bg-sand px-4 py-3 text-sm text-ink-3">
            {!today.on
              ? "Starting meetings is switched off right now. You can still join with a link."
              : `You've used your ${today.minutesPerDay} minutes of meetings for today. You get ${today.minutesPerDay} more tomorrow, and you can still join other people's.`}
          </p>
        )}
      </section>

      <section className="mt-4 rounded-[20px] border border-line bg-card p-5 sm:p-6">
        <h2 className="font-extrabold">Join with a link or code</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.length >= 6) window.location.href = `/meet/${typed}`;
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. K7Q2M9H4QX"
            aria-label="Meeting link or code"
            className="h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3.5 text-sm uppercase placeholder:normal-case focus:border-ink/40 focus:outline-none"
          />
          <button type="submit" disabled={typed.length < 6} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-50">
            Join
          </button>
        </form>
      </section>
    </div>
  );
}
