"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { GalleryPhoto } from "@/lib/site-galleries";
import type { PendingUpload } from "./useGalleryUploads";

/** The few animations the galleries workspace uses. All of them stand still for people who ask for less motion. */
export function GalleryStyles() {
  return (
    <style>{`
@keyframes gl-pop{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:none}}
@keyframes gl-sheen{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
@keyframes gl-skel{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes gl-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes gl-slide{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.gl-pop{animation:gl-pop .35s cubic-bezier(.2,.8,.2,1) both}
.gl-sheen{background:linear-gradient(100deg,transparent 30%,rgb(255 255 255/.28) 50%,transparent 70%);animation:gl-sheen 1.5s ease-in-out infinite}
.gl-skel{background:linear-gradient(100deg,var(--color-sand) 30%,var(--color-line) 50%,var(--color-sand) 70%);background-size:200% 100%;animation:gl-skel 1.6s linear infinite}
.gl-bob{animation:gl-bob 1.3s ease-in-out infinite}
.gl-slide{animation:gl-slide .25s ease-out both}
@media (prefers-reduced-motion:reduce){.gl-pop,.gl-sheen,.gl-skel,.gl-bob,.gl-slide{animation:none}}
`}</style>
  );
}

/** A ring that fills as a picture is sent. Shows words in the middle. */
function Ring({ value, label, size = 56 }: { value: number; label: string; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))} style={{ transition: "stroke-dashoffset 0.25s ease" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums">{label}</span>
    </div>
  );
}

/** How full a project is, as a small gauge. */
export function CapacityRing({ count, limit }: { count: number; limit: number }) {
  const full = count >= limit;
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative size-11 shrink-0", full ? "text-amber-500" : "text-brand-500")} role="img" aria-label={`${count} of ${limit} pictures`}>
      <svg viewBox="0 0 44 44" className="-rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--color-line)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, count / Math.max(1, limit)))} style={{ transition: "stroke-dashoffset 0.4s ease" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[12px] font-extrabold tabular-nums text-ink">{count}</span>
    </div>
  );
}

/** A picture that is in the project. A just-sent one shows the copy from the photographer's own device until the saved one has loaded. */
export function PhotoTile({ photo, index, busy, onRemove, onSettled }: { photo: GalleryPhoto; index: number; busy: boolean; onRemove: () => void; onSettled: (preview: string) => void }) {
  const [loaded, setLoaded] = useState(false);
  const preview = photo.preview;

  return (
    <li className={cn("gl-pop group relative aspect-square overflow-hidden rounded-[12px] bg-sand", !loaded && !preview && "gl-skel")}>
      {preview && !loaded && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.url}
        alt={`Picture ${index + 1}`}
        loading="lazy"
        onLoad={() => {
          setLoaded(true);
          if (preview) onSettled(preview);
        }}
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      {photo.favourite && (
        <span title="Your client's favourite" className="gl-pop absolute bottom-1.5 left-1.5 flex size-7 items-center justify-center rounded-full bg-white text-red-500 shadow-md">
          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-label="Favourite"><path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 6.1-8 11-8 11z" /></svg>
        </span>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        aria-label={`Remove picture ${index + 1}`}
        title="Remove"
        className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-black/60 text-[18px] leading-none text-white backdrop-blur-sm hover:bg-black/80 focus-visible:opacity-100 disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100"
      >
        ×
      </button>
    </li>
  );
}

/** A picture on its way: shows itself straight away, then fills a ring as it is sent. */
export function UploadTile({ item, onRetry, onDismiss }: { item: PendingUpload; onRetry: () => void; onDismiss: () => void }) {
  const failed = item.state === "failed";
  const saving = item.state === "sending" && item.progress >= 0.99;
  const label = item.state === "waiting" ? "Queued" : saving ? "Saving" : `${Math.round(item.progress * 100)}%`;

  return (
    <li className="gl-pop relative aspect-square overflow-hidden rounded-[12px] bg-sand" aria-label={`${item.name}: ${failed ? "failed" : label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.preview} alt="" className={cn("absolute inset-0 size-full object-cover transition-all duration-500", failed ? "grayscale" : "scale-110 blur-[6px]")} />
      <div className={cn("absolute inset-0", failed ? "bg-red-950/70" : "bg-black/35")} />
      {!failed && <div className="gl-sheen absolute inset-0" aria-hidden="true" />}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-white">
        {failed ? (
          <>
            <p className="line-clamp-3 text-center text-[12px] font-semibold leading-tight">{item.note}</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={onRetry} className="h-8 rounded-full bg-white px-3 text-[12px] font-bold text-black hover:bg-white/90">Try again</button>
              <button type="button" onClick={onDismiss} className="h-8 rounded-full bg-white/20 px-3 text-[12px] font-semibold hover:bg-white/30">Remove</button>
            </div>
          </>
        ) : (
          <Ring value={item.state === "waiting" ? 0 : item.progress} label={label} />
        )}
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-5 text-[11px] font-medium text-white/90">{item.name}</p>
    </li>
  );
}
