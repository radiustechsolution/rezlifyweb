"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Orbit's moving parts. All of them stay put when the owner switches animations off, or the visitor asks for less motion. */
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Rises and fades in the first time it comes on screen. What is already on screen is left alone, so nothing blinks. */
export function Reveal({ children, className, delay = 0, still }: { children: ReactNode; className?: string; delay?: number; still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || still || calm() || el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.classList.add("or-wait");
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.remove("or-wait");
        seen.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      el.classList.remove("or-wait");
    };
  }, [still]);
  return (
    <div ref={ref} className={cn("or-rv", className)} style={delay ? { transitionDelay: `${delay}s` } : undefined}>
      {children}
    </div>
  );
}

/** A photo that moves a little slower than the page as you scroll. */
export function Drift({ src, label, className, speed = -0.08, still }: { src?: string | null; label: string; className?: string; speed?: number; still?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const frame = box.current;
    const picture = img.current;
    if (!frame || !picture || still || calm()) return;
    let queued = 0;
    const paint = () => {
      queued = 0;
      const r = frame.getBoundingClientRect();
      const height = window.innerHeight;
      if (!r.height || r.bottom < -100 || r.top > height + 100) return;
      const room = r.height * 0.1;
      const off = Math.max(-room, Math.min(room, (r.top + r.height / 2 - height / 2) * speed)) - room;
      picture.style.transform = `translate3d(0,${off.toFixed(1)}px,0)`;
    };
    const ask = () => {
      if (!queued) queued = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      if (queued) window.cancelAnimationFrame(queued);
      picture.style.transform = "";
    };
  }, [src, speed, still]);

  return (
    <div ref={box} className={cn("or-drift", !still && "or-drift-on", !src && "an-ph", className)} role={src ? undefined : "img"} aria-label={src ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img ref={img} src={src} alt="" loading="lazy" /> : null}
    </div>
  );
}

/** A screenshot on a soft panel. A tall one (a phone) shows from its top; a wide one (a computer) sits in the middle. */
export function Shot({ src, label }: { src?: string | null; label: string }) {
  const [wide, setWide] = useState(false);
  const measure = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) setWide(img.naturalWidth > img.naturalHeight);
  };
  return (
    <div className={cn("or-shot", wide && "or-shot-wide")}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={measure} src={src} alt="" loading="lazy" onLoad={(e) => measure(e.currentTarget)} />
      ) : (
        <div className="an-ph or-shot-empty" role="img" aria-label={`Screenshot placeholder: ${label}`} />
      )}
    </div>
  );
}

/** A large sentence whose letters darken one by one as you scroll past it. */
export function Fill({ text, still }: { text: string; still?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = ref.current;
    if (!el || still || calm()) return;
    const letters = Array.from(el.querySelectorAll("i"));
    let queued = 0;
    const paint = () => {
      queued = 0;
      const r = el.getBoundingClientRect();
      const height = window.innerHeight;
      if (!r.width) return;
      const atEnd = window.scrollY + height >= document.documentElement.scrollHeight - 4;
      const p = atEnd ? 1 : Math.max(0, Math.min(1, (height * 0.88 - r.top) / (r.height + height * 0.34)));
      const n = Math.round(p * letters.length);
      letters.forEach((letter, i) => letter.classList.toggle("on", i < n));
    };
    const ask = () => {
      if (!queued) queued = window.requestAnimationFrame(paint);
    };
    el.classList.add("or-filling");
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      if (queued) window.cancelAnimationFrame(queued);
      el.classList.remove("or-filling");
    };
  }, [text, still]);

  return (
    <p ref={ref} className="or-fill" aria-label={text}>
      {words.map((word, w) => (
        <span key={`${w}-${word}`} aria-hidden="true">
          <span className="or-word">
            {Array.from(word).map((letter, i) => (
              <i key={i}>{letter}</i>
            ))}
          </span>{" "}
        </span>
      ))}
    </p>
  );
}

/** The top of the home page: photos that take turns behind the words, with a small bar for each. */
export function Slides({ photos, names, moving, still, children }: { photos: string[]; names: string[]; moving: boolean; still?: boolean; children: ReactNode }) {
  const [at, setAt] = useState(0);
  const count = photos.length;
  const on = count ? at % count : 0;
  const runs = moving && !still && count > 1;

  useEffect(() => {
    if (!runs || calm()) return;
    const timer = window.setTimeout(() => setAt((n) => (n + 1) % count), 5500);
    return () => window.clearTimeout(timer);
  }, [runs, count, on]);

  return (
    <div className="or-hero">
      {photos.map((url, i) => (
        <div key={url} className={cn("or-slide", i === on && "on")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" loading={i === 0 ? "eager" : "lazy"} />
        </div>
      ))}
      <div className="or-hero-in">
        {children}
        {count > 1 && (
          <div className={cn("or-tabs", runs && "or-tabs-run")}>
            {photos.map((url, i) => (
              <button key={url} type="button" className={i === on ? "on" : undefined} aria-current={i === on} onClick={() => setAt(i)}>
                <i />
                {names[i] || <span className="sr-only">Photo {i + 1}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
