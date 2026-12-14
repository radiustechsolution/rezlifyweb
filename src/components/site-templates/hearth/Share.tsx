"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * Share one message or one book. On a phone the phone's own share sheet opens; otherwise the link is copied. The link is
 * this page's address with the item's name added, and opening it scrolls to that item (see Spotlight).
 */
export function ShareButton({
  param,
  prefix,
  slug,
  title,
  className = "hr-btn cursor-pointer bg-transparent",
  style = { color: "inherit", font: "inherit", fontWeight: 700 },
}: {
  param: "message" | "book";
  prefix: "msg" | "book";
  slug: string;
  title: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [note, setNote] = useState("");
  async function share() {
    const u = new URL(window.location.href);
    u.searchParams.set(param, slug);
    u.hash = `${prefix}-${slug}`;
    const link = u.toString();
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("Link copied");
    } catch (e) {
      // Closing the share sheet is not a problem.
      if (e instanceof DOMException && e.name === "AbortError") return;
      setNote("Could not copy. Copy the address from your browser.");
    }
    window.setTimeout(() => setNote(""), 2500);
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className={className} style={style} onClick={() => void share()} aria-label={`Share ${title}`}>Share</button>
      {note && <span role="status" className="text-[13px]" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </span>
  );
}

/**
 * Put once beside a list of items whose ids are `${prefix}-${slug}`. When the page was opened from a shared link
 * (?message=… or ?book=…) it scrolls to that item and outlines it for a few seconds. Draws nothing itself.
 */
export function Spotlight({ param, prefix, slugs }: { param: "message" | "book"; prefix: "msg" | "book"; slugs: string[] }) {
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get(param);
    if (!want || !slugs.includes(want)) return;
    const el = document.getElementById(`${prefix}-${want}`);
    if (!el) return;
    const before = { outline: el.style.outline, offset: el.style.outlineOffset };
    el.style.outline = "3px solid var(--hr-acc, currentColor)";
    el.style.outlineOffset = "6px";
    const scroll = window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
    const calm = window.setTimeout(() => { el.style.outline = before.outline; el.style.outlineOffset = before.offset; }, 6000);
    return () => {
      window.clearTimeout(scroll);
      window.clearTimeout(calm);
      el.style.outline = before.outline;
      el.style.outlineOffset = before.offset;
    };
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
