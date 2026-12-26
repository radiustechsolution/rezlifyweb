"use client";

import { useState } from "react";
import { safeUrl, youtubeThumb } from "../anchor/helpers";
import { Photo } from "./blocks";
import { MapBox } from "./MapBox";
import { PlayVideo } from "./PlayVideo";

export type Clip = { title?: string; text?: string; photo?: string; videoUrl?: string };
export type Branch = { name?: string; address?: string; time?: string; phone?: string; photo?: string };

const cover = (clip: Clip) => safeUrl(clip.photo) ?? youtubeThumb(clip.videoUrl, "max") ?? "";

/** One video with its play button, in a widescreen box. */
export function Screen({ clip, className = "" }: { clip: Clip; className?: string }) {
  return (
    <div className={`anx-round relative aspect-video w-full overflow-hidden ${className}`}>
      <PlayVideo key={clip.videoUrl} url={clip.videoUrl} title={`Play ${clip.title ?? "video"}`} className="absolute inset-0 block size-full bg-transparent">
        <Photo src={cover(clip)} label={clip.title ?? "video"} className="size-full" />
        <span className="anx-play">▶</span>
      </PlayVideo>
    </div>
  );
}

/** A big player with the other videos listed beside it. Choosing one puts it in the player. */
export function Playlist({ clips }: { clips: Clip[] }) {
  const [at, setAt] = useState(0);
  const now = clips[Math.min(at, clips.length - 1)];
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:gap-6">
      <div className="flex flex-col gap-3">
        <Screen clip={now} />
        <h3 className="an-big m-0 text-[22px] leading-tight md:text-[26px]">{now.title}</h3>
        {now.text && <p className="m-0 text-[15px] leading-[1.6]" style={{ color: "var(--an-mu)" }}>{now.text}</p>}
      </div>
      <div className="anx-card flex max-h-[460px] flex-col self-start overflow-y-auto p-2">
        {clips.map((clip, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="anx-pick flex cursor-pointer items-center gap-3 border-0 p-2.5 text-left">
            <Photo src={cover(clip)} label={clip.title ?? "video"} className="anx-thumb aspect-video w-[108px] flex-none" />
            <span className="min-w-0 text-[15px] font-bold leading-snug">{clip.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The branches listed beside one map, which moves to the branch that is chosen. */
export function BranchMap({ rows }: { rows: Branch[] }) {
  const [at, setAt] = useState(0);
  const now = rows[Math.min(at, rows.length - 1)];
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-6">
      <div className="flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="anx-card anx-choose flex cursor-pointer flex-col gap-1 p-4 text-left md:p-5">
            <span className="an-big text-[19px] leading-tight">{r.name}</span>
            <span className="text-[14px]" style={{ color: "var(--an-mu)" }}>{r.address}</span>
            {r.time && <span className="text-[14px] font-bold" style={{ color: "var(--an-act)" }}>{r.time}</span>}
          </button>
        ))}
      </div>
      <MapBox address={now.address} height="100%" className="anx-round anx-map" />
    </div>
  );
}
