"use client";

import { useEffect, useState } from "react";
import { safeUrl } from "../anchor/helpers";

/**
 * Photos that fade into each other behind a hero's words. With one photo, or with sliding switched off,
 * it is just that photo (the main one). Nothing moves for visitors who ask their device for less motion.
 */
export function HeroSlides({ photos, slides, className }: { photos: unknown[]; slides: boolean; className?: string }) {
  const urls = photos.map(safeUrl).filter((u): u is string => !!u);
  const [at, setAt] = useState(0);
  const moving = slides && urls.length > 1;

  useEffect(() => {
    if (!moving || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAt((n) => (n + 1) % urls.length), 5500);
    return () => window.clearInterval(timer);
  }, [moving, urls.length]);

  if (urls.length === 0) return <div className={`an-ph ${className ?? ""}`} role="img" aria-label="Photo placeholder" />;

  return (
    <div className={className}>
      {(moving ? urls : urls.slice(0, 1)).map((url, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={url} src={url} alt="" loading={i === 0 ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover transition-opacity duration-[900ms]" style={{ opacity: i === at % urls.length ? 1 : 0 }} />
      ))}
      {moving && (
        <div className="absolute bottom-3 right-4 z-[2] flex gap-1.5 md:bottom-5 md:right-7">
          {urls.map((_, i) => (
            <button key={i} type="button" onClick={() => setAt(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === at % urls.length} className="size-2.5 cursor-pointer rounded-full border-0 p-0" style={{ background: "#fff", opacity: i === at % urls.length ? 1 : 0.45 }} />
          ))}
        </div>
      )}
    </div>
  );
}
