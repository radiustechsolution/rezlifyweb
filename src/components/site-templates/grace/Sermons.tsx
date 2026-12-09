"use client";

import { useState } from "react";
import { safeUrl, youtubeId, youtubeThumb } from "../anchor/helpers";
import { PlayVideo } from "../shared/PlayVideo";

type Sermon = { title?: string; speaker?: string; length?: string; date?: string; videoUrl?: string; audioUrl?: string };

/** YouTube's big picture; when a video has none, its smaller one, enlarged so its black bars fall outside the frame. */
function BigThumb({ url }: { url: string }) {
  const [small, setSmall] = useState(false);
  const src = youtubeThumb(url, small ? "hq" : "max");
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={src} src={src} alt="" onError={() => setSmall(true)} className="absolute inset-0 size-full object-cover" style={small ? { transform: "scale(1.36)" } : undefined} />;
}

/** The latest sermons: tap one to put it in the big player. */
export function Sermons({ list, allHref, photo, hasPhoto }: { list: Sermon[]; allHref: string; photo: React.ReactNode; hasPhoto: boolean }) {
  const [open, setOpen] = useState(0);
  const sel = list[Math.min(open, list.length - 1)];
  if (!sel) return null;
  const video = safeUrl(sel.videoUrl);
  const audio = safeUrl(sel.audioUrl);
  const selThumb = youtubeThumb(sel.videoUrl, "max");
  const pill = "flex min-h-11 items-center rounded-full border border-white/50 px-5 text-sm font-semibold text-white no-underline";

  return (
    <div className="grid gap-4 md:grid-cols-[7fr_4fr] md:gap-5">
      <div className="relative isolate flex min-h-[340px] items-end overflow-hidden rounded-[24px] md:min-h-[500px] md:rounded-[32px]">
        <div className="absolute inset-0 -z-20">
          {photo}
          {/* With no photo of their own, the player shows the picture YouTube made for the video. */}
          {!hasPhoto && selThumb && <BigThumb key={sel.videoUrl} url={sel.videoUrl ?? ""} />}
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "linear-gradient(0deg, rgba(5,10,25,.88), transparent 60%)" }} />
        <PlayVideo key={sel.videoUrl ?? open} url={sel.videoUrl} title={`Play ${sel.title ?? "sermon"}`} className="absolute left-1/2 top-[44%] flex size-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-2xl md:size-[84px] md:text-[28px]" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>▶</PlayVideo>
        <div className="flex w-full flex-col gap-3 p-5 text-white md:p-7">
          <div>
            <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>NOW PLAYING</div>
            <div key={open} className="an-big gr-swap mt-1 text-[28px] leading-[1.05] md:text-[40px]">{sel.title}</div>
            <div className="mt-1 text-sm opacity-80">{[sel.speaker, sel.date].filter(Boolean).join(" · ")}</div>
          </div>
          {(video || audio) && (
            <div className="flex flex-wrap gap-2.5">
              {video && !youtubeId(video) && <a href={video} className={pill} target="_blank" rel="noopener noreferrer">Watch video</a>}
              {audio && <a href={audio} className={pill} download>Download</a>}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3">
        {list.slice(0, 3).map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(i)}
            aria-pressed={i === open}
            className="gr-row flex w-full cursor-pointer items-center gap-3.5 rounded-[20px] border-[1.5px] p-3 text-left"
            style={{ borderColor: i === open ? "var(--an-act)" : "var(--an-line)", background: i === open ? "var(--an-card)" : "transparent", color: "inherit", font: "inherit" }}
          >
            <span className="relative flex h-[76px] w-[104px] flex-none items-center justify-center overflow-hidden rounded-xl text-lg md:w-[120px]" style={{ background: "var(--an-card2)", color: "var(--an-act)" }} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {youtubeThumb(s.videoUrl) && <img src={youtubeThumb(s.videoUrl)!} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
              <span className={youtubeThumb(s.videoUrl) ? "relative flex size-8 items-center justify-center rounded-full text-sm" : undefined} style={youtubeThumb(s.videoUrl) ? { background: "var(--an-btn)", color: "var(--an-btnt)" } : undefined}>▶</span>
            </span>
            <span className="min-w-0">
              <strong className="block text-base md:text-[17px]">{s.title}</strong>
              <span className="mt-0.5 block text-[13px]" style={{ color: "var(--an-mu)" }}>{[s.speaker, s.date, s.length].filter(Boolean).join(" · ")}</span>
            </span>
          </button>
        ))}
        <a href={allHref} className="flex min-h-[52px] items-center justify-center rounded-[14px] border-[1.5px] font-bold no-underline" style={{ borderColor: "var(--an-line)" }}>All sermons ↗</a>
      </div>
    </div>
  );
}
