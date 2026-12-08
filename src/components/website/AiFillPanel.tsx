"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * "Fill in with AI": the owner describes the business and the empty [bracketed] parts of the website are written.
 * Words they already wrote are never changed, and nothing is published.
 */
export function AiFillPanel({ busy, onFill, onClose }: { busy: boolean; onFill: (description: string) => Promise<void>; onClose: () => void }) {
  const [text, setText] = useState("");
  const ready = text.trim().length >= 15;

  return (
    <div className="mt-4 rounded-[16px] border border-line bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Fill in with AI</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Tell us about your business and we will write the parts that still have [brackets]. Anything you already wrote stays as it is. We never make up prices, reviews, phone numbers or addresses.
          </p>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 text-sm font-semibold text-muted hover:text-ink">Close</button>
      </div>
      <textarea
        className="mt-3 min-h-[110px] w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none"
        value={text}
        maxLength={800}
        placeholder="What you sell or do, where you are, who your customers are, what makes you special."
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !ready}
          onClick={() => void onFill(text.trim())}
          className={cn("inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3", (busy || !ready) && "opacity-50")}
        >
          {busy ? "Writing…" : "Write the empty parts"}
        </button>
        <span className="text-[13px] text-subtle">{text.trim().length}/800</span>
      </div>
    </div>
  );
}
