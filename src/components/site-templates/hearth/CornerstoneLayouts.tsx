"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { safeUrl, youtubeThumb } from "../anchor/helpers";
import { Words } from "./Words";
import { PlayVideo } from "../shared/PlayVideo";
import { PlayInBar } from "../shared/SitePlayer";
import { ShareButton, Spotlight } from "./Share";
import { slugsOf } from "./slugs";

const muted = { color: "var(--an-mu)" } as const;

const Triangle = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
);

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ----------------------------------- hero ---------------------------------- */

export type HeroLatest = { title?: string; speaker?: string; date?: string; videoUrl?: string };
export type HeroUpcoming = { name?: string; when?: string; place?: string; text?: string };

/**
 * The welcome with three tabs: the welcome itself, the latest message and the next event. The active tab has a thin line
 * that fills while it shows, then the next tab opens. It stops when the visitor hovers or touches it, and never moves
 * for visitors who asked for less motion or when the owner switched moving parts off.
 */
export function HeroTabs({ eyebrow, title, intro, buttons, photo, latest, upcoming, watchHref, eventsHref, moving }: {
  eyebrow: ReactNode; title: ReactNode; intro: ReactNode; buttons: ReactNode; photo: string | null;
  latest: HeroLatest | null; upcoming: HeroUpcoming | null; watchHref: string; eventsHref: string; moving: boolean;
}) {
  const tabs = [{ key: "welcome", label: "Welcome" }, ...(latest ? [{ key: "latest", label: "Latest" }] : []), ...(upcoming ? [{ key: "upcoming", label: "Upcoming" }] : [])];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const auto = moving && tabs.length > 1;

  useEffect(() => {
    if (!auto || paused || reduced()) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % tabs.length), 8000);
    return () => window.clearTimeout(t);
  }, [auto, paused, i, tabs.length]);

  const now = tabs[Math.min(i, tabs.length - 1)].key;
  const video = latest ? safeUrl(latest.videoUrl) : null;

  return (
    <section id="top" className="cs-hero hr-onp relative flex flex-col overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
      <div aria-hidden="true" className="absolute inset-0 cs-hero-bg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="" className="hr-img absolute inset-0 size-full object-cover" />}
      </div>
      <div aria-hidden="true" className="absolute inset-0 cs-hero-shade" />
      <div className="an-wrap relative flex flex-1 flex-col items-center justify-center pb-10 pt-[120px] text-center md:pt-[140px]">
        <div key={now} className="cs-swap flex max-w-[820px] flex-col items-center">
          {now === "welcome" && (
            <>
              {eyebrow && <div className="cs-eyebrow">{eyebrow}</div>}
              <h1 className="hr-h m-0 mt-4 whitespace-pre-line text-[clamp(34px,6.4vw,60px)] !leading-[1.08]">{title}</h1>
              {intro && <p className="mb-0 mt-5 max-w-[560px] text-base leading-[1.65] opacity-85 md:text-lg">{intro}</p>}
              <div className="mt-8 flex flex-wrap justify-center gap-3">{buttons}</div>
            </>
          )}
          {now === "latest" && latest && (
            <>
              <div className="cs-eyebrow">Latest message</div>
              <h2 className="hr-h m-0 mt-4 text-[clamp(30px,5.4vw,52px)] !leading-[1.1]">{latest.title}</h2>
              <p className="mb-0 mt-4 text-base opacity-85 md:text-lg">{[latest.speaker, latest.date].filter(Boolean).join(" · ")}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {video ? (
                  <PlayVideoButton url={video} title={`Play ${latest.title ?? "message"}`} />
                ) : (
                  <a href={watchHref} className="hr-btn hr-btn-fill">Watch and listen</a>
                )}
                <a href={watchHref} className="hr-btn">All messages</a>
              </div>
            </>
          )}
          {now === "upcoming" && upcoming && (
            <>
              <div className="cs-eyebrow">Next event</div>
              <h2 className="hr-h m-0 mt-4 text-[clamp(30px,5.4vw,52px)] !leading-[1.1]">{upcoming.name}</h2>
              <p className="mb-0 mt-4 text-base opacity-85 md:text-lg">{[upcoming.when, upcoming.place].filter(Boolean).join(" · ")}</p>
              {upcoming.text && <p className="mb-0 mt-3 max-w-[520px] text-base leading-[1.6] opacity-75">{upcoming.text}</p>}
              <div className="mt-8"><a href={eventsHref} className="hr-btn hr-btn-fill">See events</a></div>
            </>
          )}
        </div>
      </div>
      <div className="an-wrap relative w-full">
        <div role="tablist" aria-label="Show" className="flex">
          {tabs.map((t, n) => (
            <button key={t.key} type="button" role="tab" aria-selected={n === i} onClick={() => setI(n)} className="cs-tab" data-on={n === i ? "1" : "0"}>
              <span>{t.label}</span>
              {n === i && <span key={`${i}-${paused}`} className="cs-bar" style={{ animationDuration: "8s", animationPlayState: !auto || paused || reduced() ? "paused" : "running", transform: auto ? undefined : "scaleX(1)" }} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function PlayVideoButton({ url, title }: { url: string; title: string }) {
  return (
    <span className="relative inline-flex">
      <PlayVideo url={url} title={title} className="hr-btn hr-btn-fill"><span className="inline-flex items-center gap-2"><Triangle size={16} />Play message</span></PlayVideo>
    </span>
  );
}

/* --------------------------- sermons that stack up -------------------------- */

export type StackMessage = { title?: string; speaker?: string; date?: string; length?: string; videoUrl?: string; audioUrl?: string; photo?: string; text?: string };

/**
 * The latest messages as cards that pile on top of each other while the visitor scrolls: each card sticks near the top
 * and the next one slides up over it. The covered card shrinks a little. Only transform and opacity change, once per
 * frame, and only while the pile is on the screen. With moving parts off, or less motion asked for, it is a plain list.
 */
export function SermonStack({ list, moving }: { list: StackMessage[]; moving: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [sound, setSound] = useState<number | null>(null);
  const shown = list.slice(0, 5);
  const slugs = slugsOf(list.map((x) => x.title), "message");

  useEffect(() => {
    const root = box.current;
    if (!root || !moving || reduced()) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-cs-card]"));
    let raf = 0;
    let live = false;

    const tick = () => {
      raf = 0;
      const phone = window.innerWidth < 768;
      const step = phone ? 10 : 14;
      for (let n = 0; n < cards.length; n++) {
        const card = cards[n];
        const next = cards[n + 1];
        const shade = card.querySelector<HTMLElement>("[data-cs-shade]");
        if (!next) { card.style.transform = ""; if (shade) shade.style.opacity = "0"; continue; }
        const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
        const room = card.offsetHeight + 24 - step;
        const p = Math.min(1, Math.max(0, 1 - (gap - step) / Math.max(1, room)));
        card.style.transform = p > 0 ? `scale(${(1 - 0.045 * p).toFixed(4)})` : "";
        if (shade) shade.style.opacity = String((p * 0.1).toFixed(3));
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const on = () => { if (live) return; live = true; window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask); ask(); };
    const off = () => { if (!live) return; live = false; window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };

    if (!("IntersectionObserver" in window)) { on(); return off; }
    const io = new IntersectionObserver((entries) => { entries.forEach((e) => (e.isIntersecting ? on() : off())); }, { rootMargin: "200px 0px" });
    io.observe(root);
    return () => { io.disconnect(); off(); if (raf) cancelAnimationFrame(raf); cards.forEach((c) => { c.style.transform = ""; }); };
  }, [moving, shown.length]);

  return (
    <div ref={box} className={moving ? "cs-stack" : "cs-stack cs-flat"}>
      <Spotlight param="message" prefix="msg" slugs={slugs} />
      {shown.map((m, n) => {
        const video = safeUrl(m.videoUrl);
        const audio = safeUrl(m.audioUrl);
        const src = safeUrl(m.photo) ?? youtubeThumb(m.videoUrl, "hq");
        return (
          <article key={n} id={`msg-${slugs[n]}`} data-cs-card className="cs-stack-card" style={{ ["--i" as string]: n }}>
            <div className="cs-stack-text">
              <div className="text-[13px]" style={muted}>{[m.date, m.speaker].filter(Boolean).join(" · ")}</div>
              <h3 className="hr-h m-0 mt-2 text-[clamp(24px,3.4vw,32px)] !leading-[1.12]">{m.title}</h3>
              {m.text && <p className="mb-0 mt-3 text-[15px] leading-[1.6]" style={muted}>{m.text}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {video ? (
                  <PlayVideo url={video} title={`Play ${m.title ?? "message"}`} className="hr-btn hr-btn-fill"><span className="inline-flex items-center gap-2">Play sermon <Triangle size={14} /></span></PlayVideo>
                ) : audio ? (
                  <button type="button" className="hr-btn hr-btn-fill cursor-pointer" onClick={() => setSound(sound === n ? null : n)}><span className="inline-flex items-center gap-2">Listen <Triangle size={14} /></span></button>
                ) : null}
                {m.length && <span className="text-[13px]" style={muted}>{m.length}</span>}
                <ShareButton param="message" prefix="msg" slug={slugs[n]} title={m.title ?? "this message"} />
              </div>
              {audio && sound === n && <PlayInBar url={audio} label={m.title ?? "message"} speaker={m.speaker} onClose={() => setSound(null)} />}
            </div>
            <div className="cs-stack-pic hr-pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {src ? <img src={src} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
            </div>
            <div data-cs-shade aria-hidden="true" className="cs-shade" />
          </article>
        );
      })}
    </div>
  );
}

/* ----------------------------- beliefs carousel ---------------------------- */

export type BeliefCard = { q?: string; a?: string };

/** Cards that slide sideways: swipe on a phone, arrows and dots on a computer. */
export function BeliefsCarousel({ beliefs }: { beliefs: BeliefCard[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  const go = (n: number) => {
    const el = rail.current;
    const card = el?.children[n] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: reduced() ? "auto" : "smooth" });
  };

  const onScroll = () => {
    const el = rail.current;
    if (!el) return;
    let best = 0;
    let dist = Infinity;
    for (let n = 0; n < el.children.length; n++) {
      const d = Math.abs((el.children[n] as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft);
      if (d < dist) { dist = d; best = n; }
    }
    setAt(best);
  };

  return (
    <div>
      <div ref={rail} onScroll={onScroll} className="cs-rail" tabIndex={0} aria-label="Beliefs">
        {beliefs.map((b, n) => (
          <div key={n} className="cs-belief hr-card">
            <div className="hr-h text-[20px]">{`${n + 1}. ${b.q ?? ""}`}</div>
            <p className="mb-0 mt-3 text-[15px] leading-[1.65]" style={muted}><Words c={b} k="a" /></p>
          </div>
        ))}
      </div>
      {beliefs.length > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-2" aria-hidden="true">
            {beliefs.map((_, n) => <span key={n} className="cs-dot" data-on={n === at ? "1" : "0"} />)}
          </div>
          <div className="flex gap-2">
            <button type="button" className="cs-arrow" aria-label="Previous belief" onClick={() => go(Math.max(0, at - 1))}>‹</button>
            <button type="button" className="cs-arrow" aria-label="Next belief" onClick={() => go(Math.min(beliefs.length - 1, at + 1))}>›</button>
          </div>
        </div>
      )}
    </div>
  );
}
