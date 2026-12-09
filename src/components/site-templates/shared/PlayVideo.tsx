"use client";

import { useState } from "react";
import { safeUrl, youtubeId } from "../anchor/helpers";

const frame = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
const allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";

function Close({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close video" className="absolute right-3 top-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-black/70 text-lg text-white">
      ✕
    </button>
  );
}

/**
 * A play button. For a YouTube link the video plays right there on the website, covering the box the button sits in
 * (that box needs to be `relative`); for any other link it opens that link. Give it a `key` that changes with the
 * video so a new video starts from the button again.
 */
export function PlayVideo({ url, title = "Play video", className, style, children }: { url: unknown; title?: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const id = youtubeId(url);
  const href = safeUrl(url);

  if (!id) {
    return href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={title} className={className} style={style}>{children}</a>
    ) : (
      <span aria-hidden="true" className={className} style={style}>{children}</span>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOn(true)} aria-label={title} className={`${className ?? ""} cursor-pointer border-0 p-0`} style={style}>{children}</button>
      {on && (
        <div className="absolute inset-0 z-30 bg-black">
          <iframe src={frame(id)} title={title} allow={allow} allowFullScreen className="size-full border-0" />
          <Close onClick={() => setOn(false)} />
        </div>
      )}
    </>
  );
}

/** Puts the video in place of what it wraps (a play button and a sound bar, say) when it is tapped. Not YouTube: just shows what it wraps. */
export function InlineVideo({ url, title = "Play video", children }: { url: unknown; title?: string; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const id = youtubeId(url);
  if (!id) return <>{children}</>;

  return on ? (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
      <iframe src={frame(id)} title={title} allow={allow} allowFullScreen className="size-full border-0" />
      <Close onClick={() => setOn(false)} />
    </div>
  ) : (
    <button type="button" onClick={() => setOn(true)} aria-label={title} className="m-0 flex cursor-pointer items-center gap-3.5 border-0 bg-transparent p-0 text-left" style={{ color: "inherit" }}>
      {children}
    </button>
  );
}
