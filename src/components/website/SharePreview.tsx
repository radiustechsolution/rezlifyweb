"use client";

import { useEffect, useState } from "react";
import { getPreviewLink, makePreviewLink, stopPreviewLink, type PreviewLink } from "@/lib/site-builder";
import { cn } from "@/lib/utils";

const CHOICES = [15, 30, 60] as const;

/** Where a shared preview lives: always on rezlify.com, so it opens for people who are not signed in. */
const originForLinks = () => (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "https://rezlify.com" : window.location.origin);

/**
 * "Share" in the builder's top bar: a temporary link to the website as it is now, for showing it to someone
 * before it is published. It works for up to an hour, then stops.
 */
export function SharePreview() {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<PreviewLink | null>(null);
  const [minutes, setMinutes] = useState<number>(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError("");
    getPreviewLink()
      .then((current) => !cancelled && setLink(current))
      .catch(() => !cancelled && setError("We could not check your link. Try again."));
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open]);

  const left = link ? new Date(link.expiresAt).getTime() - now : 0;
  const active = link !== null && left > 0;
  const url = active ? `${originForLinks()}/preview/${link.token}` : "";
  const mins = Math.max(1, Math.ceil(left / 60000));

  async function make() {
    setBusy(true);
    setError("");
    try {
      setLink(await makePreviewLink(minutes));
      setNow(Date.now());
      setCopied(false);
    } catch {
      setError("We could not make the link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    setBusy(true);
    setError("");
    try {
      await stopPreviewLink();
      setLink(null);
    } catch {
      setError("We could not stop sharing. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy did not work. Select the link and copy it.");
    }
  }

  return (
    <details className="relative" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary aria-label="Share a preview link" title="Share a preview link" className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-[12px] border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-sand [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
        </svg>
        <span className="hidden xl:inline">Share</span>
      </summary>
      <div className="absolute right-0 z-30 mt-1.5 w-[min(22rem,calc(100vw-1.5rem))] rounded-[14px] border border-line bg-card p-4 shadow-lift">
        <p className="m-0 text-[15px] font-extrabold">Share a preview</p>
        <p className="m-0 mt-1 text-[13px] leading-snug text-muted">Let someone see your website before it is published. The link shows your latest changes and stops working when time is up.</p>

        {active ? (
          <>
            <input readOnly value={url} aria-label="Preview link" onFocus={(e) => e.currentTarget.select()} className="mt-3 h-10 w-full rounded-[10px] border border-line bg-sand px-3 text-[13px]" />
            <p className="m-0 mt-2 text-[13px] font-semibold text-amber-600">Ends in {mins} {mins === 1 ? "minute" : "minutes"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="inline-flex h-10 items-center rounded-[10px] bg-brand-500 px-4 text-sm font-bold text-white hover:opacity-90">
                {copied ? "Copied" : "Copy link"}
              </button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Have a look at my website before it goes live: ${url}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-[10px] border border-line-strong px-4 text-sm font-semibold text-ink no-underline hover:bg-sand">
                WhatsApp
              </a>
              <button type="button" disabled={busy} onClick={stop} className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-red-600 hover:bg-sand disabled:opacity-50">
                Stop sharing
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="m-0 mt-3 text-[13px] font-semibold">Link works for</p>
            <div className="mt-1.5 flex gap-2" role="radiogroup" aria-label="How long the link works">
              {CHOICES.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={minutes === m} onClick={() => setMinutes(m)} className={cn("h-10 flex-1 rounded-[10px] border text-sm font-semibold", minutes === m ? "border-brand-500 bg-brand-50 text-brand-500" : "border-line-strong text-ink hover:bg-sand")}>
                  {m === 60 ? "1 hour" : `${m} min`}
                </button>
              ))}
            </div>
            <button type="button" disabled={busy} onClick={make} className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-brand-500 px-4 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
              {busy ? "Making the link…" : "Make a link"}
            </button>
          </>
        )}
        {error && <p role="alert" className="m-0 mt-2 text-[13px] text-red-600">{error}</p>}
        <p className="m-0 mt-3 text-[12px] leading-snug text-subtle">Anyone with the link can look, but not buy or change anything. Making a new link stops the old one.</p>
      </div>
    </details>
  );
}
