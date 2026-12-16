"use client";

import { useState } from "react";

/** Share one book's own page. On a phone the phone's share sheet opens; otherwise the link is copied. */
export function ShareBook({ slug, title, basePath = "" }: { slug: string; title: string; basePath?: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const link = `${window.location.origin}${basePath}/book/${slug}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("Link copied");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setNote("Could not copy. Copy the address from your browser.");
    }
    window.setTimeout(() => setNote(""), 2500);
  }
  return (
    <span className="inline-flex items-center justify-center gap-2">
      <button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => void share()} aria-label={`Share ${title}`}>Share</button>
      {note && <span role="status" className="text-[13px]" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </span>
  );
}
