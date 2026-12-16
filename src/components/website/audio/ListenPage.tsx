"use client";

import { useState } from "react";
import { formatLength } from "@/lib/site-audio";

/** The public page of a shared recording: its name, a player and a Download button. */
export function ListenPage({ token, title, seconds, url }: { token: string; title: string; seconds: number | null; url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const link = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Cancelled or blocked: nothing to do.
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col justify-center gap-5 px-5 py-8 text-ink">
      <div className="rounded-[16px] border border-line bg-card p-5 shadow-card">
        <p className="m-0 text-[12px] font-semibold uppercase tracking-wide text-muted">Recording</p>
        <h1 className="m-0 mt-1 text-[22px] font-extrabold leading-tight tracking-[-0.01em]">{title}</h1>
        {seconds ? <p className="m-0 mt-1 text-[13px] tabular-nums text-muted">{formatLength(seconds)}</p> : null}
        <audio className="mt-4 w-full" controls preload="metadata" src={url} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={`/api/listen/${token}/download`} className="inline-flex h-11 items-center justify-center rounded-[12px] bg-ink px-4 text-[14px] font-semibold text-card hover:opacity-90">Download</a>
          <button type="button" onClick={() => void share()} className="inline-flex h-11 items-center justify-center rounded-[12px] border border-line-strong bg-card px-4 text-[14px] font-semibold text-ink hover:bg-sand">{copied ? "Link copied" : "Share"}</button>
        </div>
      </div>
    </main>
  );
}
