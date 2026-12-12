"use client";

import { useState } from "react";
import { safeUrl, youtubeId, youtubeThumb } from "../anchor/helpers";
import { PlayVideo } from "../shared/PlayVideo";

export type Message = { title?: string; speaker?: string; date?: string; length?: string; videoUrl?: string; audioUrl?: string; photo?: string; text?: string };

const kindOf = (m: Message) => {
  const v = Boolean(safeUrl(m.videoUrl));
  const a = Boolean(safeUrl(m.audioUrl));
  return v && a ? "Video + audio" : a ? "Audio" : "Video";
};

const frame = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

const Triangle = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
);

/** The picture of a message: the owner's photo, or the one YouTube made for the video. */
function Cover({ m }: { m: Message }) {
  const src = safeUrl(m.photo) ?? youtubeThumb(m.videoUrl, "hq");
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" className="hr-img" /> : null;
}

/** The audio bar: it plays right here on the page. */
function AudioBar({ url, label, onClose }: { url: string; label: string; onClose?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-full border px-3 py-2" style={{ borderColor: "var(--hr-btnline)" }}>
      <audio controls autoPlay src={url} aria-label={label} className="h-9 w-full min-w-0 flex-1" />
      {onClose && <button type="button" onClick={onClose} aria-label="Close audio" className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-lg" style={{ color: "inherit" }}>✕</button>}
    </div>
  );
}

/** One message: a picture with its kind and length, its title and who spoke. The play button opens the video on the page. */
function Card({ m, sound, setSound, i }: { m: Message; sound: number | null; setSound: (n: number | null) => void; i: number }) {
  const audio = safeUrl(m.audioUrl);
  const video = safeUrl(m.videoUrl);
  return (
    <div className="an-rv">
      <div className="hr-pic hr-onp h-[210px] rounded-[18px]">
        <Cover m={m} />
        <span className="hr-badge left-3 top-3">{kindOf(m)}</span>
        {m.length && <span className="hr-badge bottom-3 right-3">{m.length}</span>}
        {video ? (
          <PlayVideo url={video} title={`Play ${m.title ?? "message"}`} className="hr-play size-[52px]"><Triangle size={20} /></PlayVideo>
        ) : audio ? (
          <button type="button" className="hr-play size-[52px]" aria-label={`Listen to ${m.title ?? "message"}`} onClick={() => setSound(sound === i ? null : i)}><Triangle size={20} /></button>
        ) : (
          <span className="hr-play size-[52px]" aria-hidden="true"><Triangle size={20} /></span>
        )}
      </div>
      <div className="mt-3.5 text-[19px] font-bold leading-tight">{m.title}</div>
      <div className="mt-1 text-[13px]" style={{ color: "var(--an-mu)" }}>{[m.speaker, m.date].filter(Boolean).join(" · ")}</div>
      {audio && sound === i && <div className="mt-3"><AudioBar url={audio} label={m.title ?? "message"} onClose={() => setSound(null)} /></div>}
    </div>
  );
}

/** The messages: the first one large, with Watch and Listen, and the rest as cards. Audio plays in a bar; video plays over its picture. */
export function Messages({ list, allHref, filterLabels = ["All", "Video", "Audio"] }: { list: Message[]; allHref: string; filterLabels?: string[] }) {
  const [filter, setFilter] = useState(0);
  const [sound, setSound] = useState<number | null>(null);
  const [watching, setWatching] = useState(false);
  const shown = list.filter((m) => filter === 0 || (filter === 1 ? kindOf(m) !== "Audio" : Boolean(safeUrl(m.audioUrl))));
  const [first, ...rest] = shown;
  const fv = first ? safeUrl(first.videoUrl) : null;
  const fa = first ? safeUrl(first.audioUrl) : null;
  const fid = youtubeId(fv);
  /** A YouTube link plays right here; any other link opens in a new tab. */
  const startWatching = () => { if (fid) setWatching(true); else if (fv) window.open(fv, "_blank", "noopener,noreferrer"); };

  return (
    <div>
      <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Show messages">
        {filterLabels.map((l, i) => (
          <button key={l} type="button" aria-pressed={filter === i} onClick={() => { setFilter(i); setSound(null); }}
            className="cursor-pointer rounded-full border px-4 py-1.5 text-sm font-bold"
            style={filter === i ? { background: "var(--hr-acc)", color: "var(--hr-onacc)", borderColor: "var(--hr-acc)" } : { background: "transparent", color: "var(--hr-ink2)", borderColor: "var(--hr-btnline)", font: "inherit", fontWeight: 700, fontSize: 14 }}>
            {l}
          </button>
        ))}
      </div>

      {first && (
        <div className="hr-card flex flex-wrap overflow-hidden">
          <div className="hr-pic hr-onp min-h-[280px] flex-[1_1_440px] md:min-h-[340px]">
            <Cover m={first} />
            <span className="hr-badge left-3.5 top-3.5">{kindOf(first)}</span>
            {first.length && <span className="hr-badge bottom-3.5 right-3.5">{first.length}</span>}
            {fv ? <button type="button" className="hr-play size-[72px]" aria-label={`Play ${first.title ?? "message"}`} onClick={startWatching}><Triangle size={28} /></button> : <span className="hr-play size-[72px]" aria-hidden="true"><Triangle size={28} /></span>}
            {watching && fid && (
              <div className="absolute inset-0 z-10 bg-black">
                <iframe src={frame(fid)} title={first.title ?? "Message"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="size-full border-0" />
                <button type="button" onClick={() => setWatching(false)} aria-label="Close video" className="absolute right-3 top-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-black/70 text-white">✕</button>
              </div>
            )}
          </div>
          <div className="flex flex-[1_1_360px] flex-col justify-center p-7 md:p-10">
            <div className="text-sm font-bold" style={{ color: "var(--hr-acc)" }}>{first.date}</div>
            <div className="hr-h mt-2 text-[28px] md:text-[32px]">{first.title}</div>
            <div className="mt-1 text-sm" style={{ color: "var(--an-mu)" }}>{first.speaker}</div>
            {first.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}>{first.text}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {fv && <button type="button" className="hr-btn hr-btn-fill cursor-pointer" style={{ font: "inherit", fontWeight: 700 }} onClick={startWatching}>Watch</button>}
              {fa && <button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => setSound(sound === -1 ? null : -1)}>Listen</button>}
            </div>
            {fa && sound === -1 && <div className="mt-4"><AudioBar url={fa} label={first.title ?? "message"} onClose={() => setSound(null)} /></div>}
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {rest.slice(0, 3).map((m, i) => <Card key={i} m={m} i={i} sound={sound} setSound={setSound} />)}
        </div>
      )}
      <div className="mt-8 text-center"><a href={allHref} className="hr-btn">See all messages</a></div>
    </div>
  );
}
