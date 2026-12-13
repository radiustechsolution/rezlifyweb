"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * One audio player for the whole website. Any "Listen" button hands its message to it, and it plays from a bar fixed to the
 * bottom of the page, with a button to save the message. Only one message plays at a time.
 */

type Playing = { url: string; title: string; speaker?: string } | null;

let current: Playing = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function playMessage(message: NonNullable<Playing>) {
  current = message;
  emit();
}

export function closePlayer() {
  if (!current) return;
  current = null;
  emit();
}

function usePlaying(): Playing {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => current,
    () => null,
  );
}

/**
 * Put where a Listen button used to open its own little player. It shows nothing itself: it starts the message in the page's
 * player, and tells the button (onClose) when that player is closed or moves to another message.
 */
export function PlayInBar({ url, label, speaker, onClose }: { url: string; label: string; speaker?: string; onClose?: () => void }) {
  const now = usePlaying();
  const seen = useRef(false);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    seen.current = false;
    playMessage({ url, title: label, speaker });
    return () => { if (current?.url === url) closePlayer(); };
  }, [url, label, speaker]);

  useEffect(() => {
    if (now?.url === url) seen.current = true;
    else if (seen.current) close.current?.();
  }, [now, url]);

  return null;
}

const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
};

/** Mounted once on the page. It uses the website's own colours, so it sits in the website's root. */
export function SitePlayerBar() {
  const now = usePlaying();
  const audio = useRef<HTMLAudioElement>(null);
  const [paused, setPaused] = useState(true);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setTime(0);
    setLength(0);
    setFailed(false);
  }, [now?.url]);

  if (!now) return null;

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setFailed(true)); else a.pause();
  };
  const seek = (value: number) => {
    const a = audio.current;
    if (a && Number.isFinite(a.duration)) { a.currentTime = value; setTime(value); }
  };
  const href = `/api/audio-download?${new URLSearchParams({ url: now.url, name: now.title })}`;

  return (
    <div role="region" aria-label="Audio player" className="sp-bar">
      <audio
        key={now.url}
        ref={audio}
        src={now.url}
        autoPlay
        preload="metadata"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onEnded={() => setPaused(true)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onError={() => setFailed(true)}
      />
      <div className="sp-in">
        <button type="button" className="sp-play" onClick={toggle} aria-label={paused ? "Play" : "Pause"}>
          {paused ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z" fill="currentColor" /></svg>
          )}
        </button>
        <div className="sp-text">
          <div className="sp-title">{now.title}</div>
          <div className="sp-sub">{failed ? "This message could not be played." : now.speaker || "Listening"}</div>
        </div>
        <span className="sp-time">{clock(time)}</span>
        <input
          type="range"
          className="sp-range"
          min={0}
          max={length || 0}
          step={0.5}
          value={Math.min(time, length || 0)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Position in the message"
          style={{ ["--sp-fill" as string]: length ? `${(time / length) * 100}%` : "0%" }}
        />
        <span className="sp-time sp-end">{clock(length)}</span>
        <a className="sp-dl" href={href} download aria-label={`Download ${now.title}`}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /></svg>
          <span className="sp-dl-t">Download</span>
        </a>
        <button type="button" className="sp-x" onClick={closePlayer} aria-label="Close the player">✕</button>
      </div>
    </div>
  );
}
