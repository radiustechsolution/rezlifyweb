"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type Episode = { title: string; date: string; length: string; summary: string; photo: string; audio: string };

const clock = (s: number) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;

/** One audio element for one list of episodes. Starting it stops any other sound on the page. */
function useTracks(episodes: Episode[]) {
  const audio = useRef<HTMLAudioElement>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [started, setStarted] = useState(false);

  const press = (i: number) => {
    const a = audio.current;
    if (!a) return;
    if (i === at && started) {
      if (a.paused) void a.play().catch(() => {});
      else a.pause();
      return;
    }
    setAt(i);
    setStarted(true);
    setTime(0);
    setLength(0);
    a.src = episodes[i].audio;
    void a.play().catch(() => {});
  };
  const seek = (value: number) => {
    if (audio.current && length) {
      audio.current.currentTime = value;
      setTime(value);
    }
  };
  const element = (
    <audio
      ref={audio}
      preload="none"
      onPlay={() => {
        document.querySelectorAll("audio").forEach((other) => other !== audio.current && other.pause());
        setPlaying(true);
      }}
      onPause={() => setPlaying(false)}
      onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
    />
  );
  return { element, at, time, length, press, seek, on: (i: number) => playing && at === i, open: (i: number) => started && at === i };
}
type Tracks = ReturnType<typeof useTracks>;

function Play({ t, i, title, big }: { t: Tracks; i: number; title: string; big?: boolean }) {
  return (
    <button type="button" onClick={() => t.press(i)} aria-label={`${t.on(i) ? "Pause" : "Play"} ${title}`} className={`anx-round-btn flex flex-none cursor-pointer items-center justify-center border-0 ${big ? "size-16" : "size-12"}`}>
      <svg width={big ? 22 : 17} height={big ? 22 : 17} viewBox="0 0 16 16" aria-hidden="true">
        <path d={t.on(i) ? "M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z" : "M4 2.5v11l9-5.5z"} fill="currentColor" />
      </svg>
    </button>
  );
}

function Progress({ t, title }: { t: Tracks; title: string }) {
  return (
    <span className="flex w-full items-center gap-3">
      <span className="w-10 text-[12px] tabular-nums" style={muted}>{clock(t.time)}</span>
      <input type="range" className="anx-seek" min={0} max={t.length || 0} step={0.5} value={Math.min(t.time, t.length || 0)} onChange={(e) => t.seek(Number(e.target.value))} aria-label={`Position in ${title}`} style={{ ["--fill" as string]: t.length ? `${(t.time / t.length) * 100}%` : "0%" }} />
      <span className="w-10 text-right text-[12px] tabular-nums" style={muted}>{clock(t.length)}</span>
    </span>
  );
}

/** The episode's own picture, or its number on a plain tile. */
function Cover({ e, i, total, className }: { e: Episode; i: number; total: number; className: string }) {
  return e.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={e.photo} alt="" loading="lazy" className={`anx-inside object-cover ${className}`} />
  ) : (
    <span aria-hidden="true" className={`anx-inside anx-number an-big flex items-center justify-center ${className}`}>{total - i}</span>
  );
}

const about = (e: Episode) => [e.date, e.length].filter(Boolean).join(" · ");

export function Episodes({ episodes, variant }: { episodes: Episode[]; variant: string }) {
  const t = useTracks(episodes);
  const n = episodes.length;

  if (variant === "latest") {
    const first = episodes[0];
    return (
      <>
        {t.element}
        <div className="anx-card grid gap-5 p-4 md:grid-cols-[300px_minmax(0,1fr)] md:gap-10 md:p-6">
          <Cover e={first} i={0} total={n} className="aspect-square w-full text-[90px]" />
          <div className="flex flex-col justify-center gap-4 px-1 pb-1">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em]" style={act}>Newest · {about(first)}</span>
            <h3 className="an-big m-0 text-[clamp(25px,3.4vw,40px)] leading-[1.1]">{first.title}</h3>
            {first.summary && <p className="m-0 max-w-[560px] text-[16px] leading-[1.65]" style={muted}>{first.summary}</p>}
            <div className="flex items-center gap-4 pt-1">
              <Play t={t} i={0} title={first.title} big />
              <span className="flex-1">{t.open(0) ? <Progress t={t} title={first.title} /> : <span className="text-[15px] font-bold">Play the newest one</span>}</span>
            </div>
          </div>
        </div>
        {n > 1 && (
          <div className="mt-3 flex flex-col">
            {episodes.slice(1).map((e, k) => (
              <div key={k} className="anx-row flex flex-col gap-3 py-4">
                <div className="flex items-center gap-4">
                  <Play t={t} i={k + 1} title={e.title} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="an-big text-[18px] leading-snug">{e.title}</span>
                    <span className="text-[13px]" style={muted}>{about(e)}</span>
                  </span>
                </div>
                {t.open(k + 1) && <Progress t={t} title={e.title} />}
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  if (variant === "covers") {
    return (
      <>
        {t.element}
        <div className="grid gap-4 md:gap-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 240px), 1fr))" }}>
          {episodes.map((e, i) => (
            <article key={i} className="flex flex-col gap-3">
              <div className="relative">
                <Cover e={e} i={i} total={n} className="aspect-square w-full text-[80px]" />
                <span className="absolute bottom-3 right-3">
                  <Play t={t} i={i} title={e.title} />
                </span>
              </div>
              <div className="flex flex-col gap-1 px-1">
                <h3 className="an-big m-0 text-[19px] leading-snug">{e.title}</h3>
                <span className="text-[13px]" style={muted}>{about(e)}</span>
                {t.open(i) && <span className="pt-2"><Progress t={t} title={e.title} /></span>}
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }

  if (variant === "player") {
    const now = episodes[t.at] ?? episodes[0];
    return (
      <>
        {t.element}
        <div className="anx-card grid overflow-hidden md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="anx-stage flex flex-col items-center gap-4 p-6 text-center md:p-10">
            <Cover e={now} i={t.at} total={n} className="aspect-square w-full max-w-[280px] text-[90px]" />
            <h3 className="an-big m-0 text-[24px] leading-snug">{now.title}</h3>
            <span className="text-[13px]" style={muted}>{about(now)}</span>
            <Progress t={t} title={now.title} />
            <Play t={t} i={t.at} title={now.title} big />
          </div>
          <ol className="anx-queue m-0 max-h-[560px] list-none overflow-y-auto p-2 md:p-3">
            {episodes.map((e, i) => (
              <li key={i}>
                <button type="button" onClick={() => t.press(i)} aria-pressed={i === t.at} className="anx-pick flex w-full cursor-pointer items-center gap-4 border-0 px-3 py-3 text-left">
                  <span className="w-6 flex-none text-[13px] font-bold tabular-nums" style={i === t.at ? act : muted}>{n - i}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="an-big text-[16px] leading-snug">{e.title}</span>
                    <span className="text-[13px]" style={muted}>{about(e)}</span>
                  </span>
                  <span aria-hidden="true" style={act}>{t.on(i) ? "❚❚" : "▶"}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </>
    );
  }

  // "list"
  return (
    <>
      {t.element}
      <div className="flex flex-col gap-3">
        {episodes.map((e, i) => (
          <article key={i} className="anx-card an-rv flex flex-col gap-3 p-4 md:p-5">
            <div className="flex items-center gap-4 md:gap-6">
              <Cover e={e} i={i} total={n} className="hidden size-[88px] flex-none text-[30px] sm:flex" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className="an-big m-0 text-[19px] leading-snug md:text-[21px]">{e.title}</h3>
                <span className="text-[13px]" style={muted}>{about(e)}</span>
                {e.summary && <p className="m-0 line-clamp-2 text-[14px] leading-[1.6]" style={muted}>{e.summary}</p>}
              </div>
              <Play t={t} i={i} title={e.title} />
            </div>
            {t.open(i) && <Progress t={t} title={e.title} />}
          </article>
        ))}
      </div>
    </>
  );
}

const subscribe = (tick: () => void) => {
  const timer = window.setInterval(tick, 1000);
  return () => window.clearInterval(timer);
};
const second = () => Math.floor(Date.now() / 1000);

/** The time left, counted on the visitor's own device. The page is sent with dashes, then the numbers fill in. */
export function TimeLeft({ endsAt, done, look }: { endsAt: string; done: string; look: "boxes" | "row" | "days" }) {
  const now = useSyncExternalStore(subscribe, second, () => 0);
  // A time typed without a zone is Nigerian time, wherever the visitor is.
  const end = Math.floor(Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(endsAt) ? endsAt : `${endsAt}+01:00`) / 1000);
  const left = now ? Math.max(0, end - now) : null;
  if (left === 0) return <p className="an-big m-0 text-[clamp(24px,4vw,40px)] leading-tight">{done}</p>;
  const parts: [string, number | null][] = [
    ["Days", left === null ? null : Math.floor(left / 86400)],
    ["Hours", left === null ? null : Math.floor(left / 3600) % 24],
    ["Minutes", left === null ? null : Math.floor(left / 60) % 60],
    ["Seconds", left === null ? null : left % 60],
  ];
  const two = (v: number | null) => (v === null ? "--" : String(v).padStart(2, "0"));

  if (look === "days") {
    const [days, hours, minutes] = [parts[0][1], parts[1][1], parts[2][1]];
    return (
      <div role="timer" className="flex flex-col gap-1">
        <span className="an-big text-[clamp(120px,22vw,260px)] leading-[0.85] tabular-nums" style={act}>{days === null ? "--" : days}</span>
        <span className="an-big text-[clamp(22px,3vw,32px)] leading-tight">{days === 1 ? "day" : "days"} to go</span>
        <span className="text-[15px] tabular-nums" style={muted}>and {two(hours)} hours, {two(minutes)} minutes</span>
      </div>
    );
  }
  return (
    <div role="timer" className={`grid w-full max-w-[620px] grid-cols-4 ${look === "boxes" ? "gap-2 md:gap-4" : "anx-split-time"}`}>
      {parts.map(([name, v]) => (
        <span key={name} className={`flex flex-col items-center gap-1 ${look === "boxes" ? "anx-card py-4 md:py-6" : "py-1"}`}>
          <span className="an-big text-[clamp(30px,6vw,64px)] leading-none tabular-nums">{two(v)}</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] opacity-70 md:text-[12px]">{name}</span>
        </span>
      ))}
    </div>
  );
}
