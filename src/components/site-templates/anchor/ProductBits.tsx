"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** The product's pictures: a big one, and small ones under it. Tap a small one and it becomes the big one. */
export function ProductGallery({ photos, name }: { photos: string[]; name: string }) {
  const [i, setI] = useState(0);
  const current = photos[Math.min(i, photos.length - 1)];

  return (
    <div className="flex flex-col gap-2.5 md:gap-3">
      <div className="an-ph aspect-square w-full overflow-hidden rounded-[18px] md:rounded-[26px]" role={current ? undefined : "img"} aria-label={current ? undefined : `Photo placeholder: ${name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {current ? <img key={current} src={current} alt={name} className="size-full object-cover" /> : <span>Photo</span>}
      </div>
      {photos.length > 1 && (
        <div className="grid grid-cols-5 gap-2 md:gap-2.5" role="group" aria-label="More pictures">
          {photos.map((url, n) => (
            <button
              key={url}
              type="button"
              aria-label={`Show picture ${n + 1} of ${photos.length}`}
              aria-pressed={n === i}
              onClick={() => setI(n)}
              className={cn("an-ph aspect-square cursor-pointer overflow-hidden rounded-[10px] border-2 p-0 transition-opacity md:rounded-[14px]", n === i ? "opacity-100" : "opacity-70 hover:opacity-100")}
              style={{ borderColor: n === i ? "var(--an-act)" : "transparent" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A description that shows a few lines, with "Read more" when there is more. */
export function ReadMore({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 240 || text.split("\n").length > 4;
  return (
    <div>
      <p className={cn("m-0 whitespace-pre-line text-[15px] leading-[1.65]", long && !open && "line-clamp-4")} style={{ color: "var(--an-mu)" }}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-sm font-bold underline underline-offset-2" style={{ color: "var(--an-tx)" }}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
