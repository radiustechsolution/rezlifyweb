"use client";

import type { StyleKey } from "./video-maker";

export const VIDEO_W = 720;
export const VIDEO_H = 1280;
export const END_SECONDS = 3;
const BRAND = "#0a7a55";

export type Media = HTMLVideoElement | HTMLImageElement;
export type MediaMap = Map<string, Media>;
export type RenderScene = { text: string; by: string | null; seconds: number; mediaUrl: string | null; mediaKind: "clip" | "photo" | null; credit: string | null };
export type RenderProject = { scenes: RenderScene[]; end: string; signature: string; style: StyleKey };

/** Where a clip's file is fetched from: our own address, so the picture can be drawn and recorded. */
export const clipSource = (url: string) => `/api/video-clip?u=${encodeURIComponent(url)}`;

export const totalSeconds = (p: RenderProject) => p.scenes.reduce((n, s) => n + s.seconds, 0) + END_SECONDS;

/** Loads each clip once. A clip that cannot be loaded becomes a plain dark picture instead of stopping the video. */
export async function loadClips(urls: (string | null)[], source: (url: string) => string = clipSource): Promise<Map<string, HTMLVideoElement>> {
  const out = new Map<string, HTMLVideoElement>();
  await Promise.all(
    [...new Set(urls.filter((u): u is string => Boolean(u)))].map(
      (url) =>
        new Promise<void>((resolve) => {
          const v = document.createElement("video");
          v.muted = true;
          v.loop = true;
          v.playsInline = true;
          v.preload = "auto";
          const done = (ok: boolean) => {
            window.clearTimeout(timer);
            v.onloadeddata = null;
            v.onerror = null;
            if (ok) out.set(url, v);
            resolve();
          };
          const timer = window.setTimeout(() => done(false), 20000);
          v.onloadeddata = () => done(true);
          v.onerror = () => done(false);
          v.src = source(url);
          v.load();
        }),
    ),
  );
  return out;
}

/** Photos are drawn straight from the photo service. If the browser will not let a canvas use them, they come through our own address. */
export async function loadPhotos(urls: (string | null)[], proxy: (url: string) => string = (u) => `/api/video-photo?u=${encodeURIComponent(u)}`): Promise<Map<string, HTMLImageElement>> {
  const out = new Map<string, HTMLImageElement>();
  const attempt = (src: string, cors: boolean) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      if (cors) img.crossOrigin = "anonymous";
      const timer = window.setTimeout(() => resolve(null), 20000);
      img.onload = () => { window.clearTimeout(timer); resolve(img); };
      img.onerror = () => { window.clearTimeout(timer); resolve(null); };
      img.src = src;
    });
  await Promise.all(
    [...new Set(urls.filter((u): u is string => Boolean(u)))].map(async (url) => {
      const img = (await attempt(url, true)) ?? (await attempt(proxy(url), false));
      if (img) out.set(url, img);
    }),
  );
  return out;
}

const isVideo = (m: Media): m is HTMLVideoElement => typeof HTMLVideoElement !== "undefined" && m instanceof HTMLVideoElement;
const ready = (m: Media) => (isVideo(m) ? m.readyState >= 2 : m.complete && m.naturalWidth > 0);

function lines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(test).width > maxWidth) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out.length ? out : [""];
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cover(ctx: CanvasRenderingContext2D, m: Media, zoom = 1) {
  const vw = (isVideo(m) ? m.videoWidth : m.naturalWidth) || VIDEO_W;
  const vh = (isVideo(m) ? m.videoHeight : m.naturalHeight) || VIDEO_H;
  const scale = Math.max(VIDEO_W / vw, VIDEO_H / vh) * zoom;
  const w = vw * scale;
  const h = vh * scale;
  ctx.drawImage(m, (VIDEO_W - w) / 2, (VIDEO_H - h) / 2, w, h);
}

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

/** Fits the words to the room: starts large and steps down for long captions. */
function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, start: number, maxWidth: number, maxLines: number) {
  for (let size = start; size >= 30; size -= 4) {
    ctx.font = `${weight} ${size}px ${family}`;
    const l = lines(ctx, text, maxWidth);
    if (l.length <= maxLines) return { size, l };
  }
  ctx.font = `${weight} 30px ${family}`;
  return { size: 30, l: lines(ctx, text, maxWidth) };
}

function caption(ctx: CanvasRenderingContext2D, style: StyleKey, text: string, by: string | null, p: number) {
  const slide = (1 - p) * 36;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.textBaseline = "alphabetic";

  if (style === "clean") {
    const { size, l } = fit(ctx, text, SANS, 600, 52, 560, 5);
    const lh = size * 1.3;
    const boxH = l.length * lh + 56 + (by ? 44 : 0);
    const y = VIDEO_H - 300 - boxH + slide;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 50, y, VIDEO_W - 100, boxH, 22);
    ctx.fill();
    ctx.fillStyle = "#1b1b1b";
    ctx.textAlign = "left";
    l.forEach((line, i) => ctx.fillText(line, 84, y + 28 + size + i * lh - size * 0.15));
    if (by) {
      ctx.font = `500 28px ${SANS}`;
      ctx.fillStyle = "#5b5b5b";
      ctx.fillText(by, 84, y + boxH - 22);
    }
  } else if (style === "bold") {
    const { size, l } = fit(ctx, text, SANS, 700, 72, 560, 6);
    const lh = size * 1.45;
    const top = VIDEO_H * 0.38 - (l.length * lh) / 2 + slide;
    ctx.textAlign = "left";
    l.forEach((line, i) => {
      ctx.font = `700 ${size}px ${SANS}`;
      const w = ctx.measureText(line).width;
      const y = top + i * lh;
      ctx.fillStyle = BRAND;
      ctx.fillRect(60 - 16, y, w + 32, lh - 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, 60, y + size * 1.05);
    });
    if (by) {
      ctx.font = `600 32px ${SANS}`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(by, 60, top + l.length * lh + 52);
    }
  } else if (style === "warm") {
    const { size, l } = fit(ctx, text, SERIF, 500, 54, 560, 6);
    const lh = size * 1.4;
    const boxH = l.length * lh + 72 + (by ? 46 : 0);
    const y = VIDEO_H - 250 - boxH + slide;
    ctx.fillStyle = "#f6f0e6";
    roundRect(ctx, 40, y, VIDEO_W - 80, boxH, 26);
    ctx.fill();
    ctx.fillStyle = "#3a2f24";
    ctx.textAlign = "left";
    l.forEach((line, i) => ctx.fillText(line, 80, y + 36 + size + i * lh - size * 0.2));
    if (by) {
      ctx.font = `italic 500 30px ${SERIF}`;
      ctx.fillStyle = "#6b5a48";
      ctx.fillText(by, 80, y + boxH - 24);
    }
  } else {
    const { size, l } = fit(ctx, text, SERIF, 500, 60, 580, 8);
    const lh = size * 1.5;
    const top = VIDEO_H / 2 - (l.length * lh) / 2 + slide;
    ctx.fillStyle = "#f4f1ea";
    ctx.textAlign = "center";
    l.forEach((line, i) => ctx.fillText(line, VIDEO_W / 2, top + size + i * lh));
    if (by) {
      ctx.font = `italic 500 32px ${SERIF}`;
      ctx.fillText(by, VIDEO_W / 2, top + l.length * lh + 56);
    }
  }
  ctx.restore();
}

/** One picture of the video at second t. */
export function drawFrame(ctx: CanvasRenderingContext2D, project: RenderProject, clips: MediaMap, t: number) {
  let start = 0;
  let index = -1;
  for (let i = 0; i < project.scenes.length; i++) {
    if (t < start + project.scenes[i].seconds) {
      index = i;
      break;
    }
    start += project.scenes[i].seconds;
  }

  if (index === -1) {
    // The closing card
    const local = Math.max(0, t - start);
    const p = Math.min(1, local / 0.5);
    ctx.fillStyle = BRAND;
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    const { size, l } = fit(ctx, project.end || " ", SERIF, 500, 66, 560, 5);
    const lh = size * 1.35;
    const top = VIDEO_H / 2 - (l.length * lh) / 2 - 20;
    l.forEach((line, i) => ctx.fillText(line, VIDEO_W / 2, top + size + i * lh));
    if (project.signature.trim()) {
      ctx.font = `600 34px ${SANS}`;
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillText(project.signature.trim(), VIDEO_W / 2, top + l.length * lh + 80);
    }
    const names = [...new Set(project.scenes.map((x) => x.credit).filter((c): c is string => Boolean(c)))];
    if (names.length) {
      ctx.font = `500 24px ${SANS}`;
      ctx.fillStyle = "rgba(255,255,255,.7)";
      const text = `Photos: ${names.slice(0, 3).join(", ")}${names.length > 3 ? " and others" : ""} on Unsplash`;
      ctx.fillText(text, VIDEO_W / 2, VIDEO_H - 150);
    }
    ctx.restore();
    return;
  }

  const scene = project.scenes[index];
  const local = t - start;
  ctx.fillStyle = "#1d2125";
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  const clip = scene.mediaUrl ? clips.get(scene.mediaUrl) : undefined;
  if (clip && ready(clip)) cover(ctx, clip, scene.mediaKind === "photo" ? 1 + 0.12 * Math.min(1, local / Math.max(1, scene.seconds)) : 1);
  if (project.style === "story") {
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  } else {
    ctx.fillStyle = "rgba(0,0,0,.14)";
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  }
  caption(ctx, project.style, scene.text, scene.by, Math.min(1, Math.max(0, (local - 0.1) / 0.45)));
  if (local < 0.25) {
    ctx.fillStyle = `rgba(0,0,0,${1 - local / 0.25})`;
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  }
}

/** Shows the first picture of a scene without playing the video. */
export async function drawStill(canvas: HTMLCanvasElement, project: RenderProject, clips: MediaMap, sceneIndex: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let t = 0;
  for (let i = 0; i < sceneIndex && i < project.scenes.length; i++) t += project.scenes[i].seconds;
  const scene = project.scenes[sceneIndex];
  const clip = scene?.mediaUrl ? clips.get(scene.mediaUrl) : undefined;
  if (clip && isVideo(clip) && Math.abs(clip.currentTime - 0.1) > 0.05) {
    await new Promise<void>((resolve) => {
      const done = () => { clip.removeEventListener("seeked", done); resolve(); };
      clip.addEventListener("seeked", done);
      clip.currentTime = 0.1;
      window.setTimeout(done, 1500);
    });
  }
  drawFrame(ctx, project, clips, t + 1.2);
}

export const recordingType = () => {
  if (typeof MediaRecorder === "undefined") return null;
  return ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
};

/**
 * Plays the whole video on the canvas in real time. With record on, the picture is recorded as it plays and the file is returned.
 * It takes as long as the video does, and the tab has to stay open.
 */
export async function playVideo(
  canvas: HTMLCanvasElement,
  project: RenderProject,
  clips: MediaMap,
  opts: { record: boolean; onProgress?: (seconds: number, total: number) => void; signal?: AbortSignal },
): Promise<{ blob: Blob; type: string } | null> {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser cannot make videos.");
  const total = totalSeconds(project);

  let recorder: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  let type = "";
  if (opts.record) {
    const picked = recordingType();
    if (!picked || typeof canvas.captureStream !== "function") throw new Error("This browser cannot record video. Try Chrome, Edge or Safari.");
    type = picked.split(";")[0];
    recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: picked, videoBitsPerSecond: 4_000_000 });
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.start(500);
  }

  const stopped = new Promise<void>((resolve) => { if (recorder) recorder.onstop = () => resolve(); else resolve(); });
  const begin = performance.now();
  let playing = -1;
  const startTimes: number[] = [];
  let acc = 0;
  for (const s of project.scenes) { startTimes.push(acc); acc += s.seconds; }

  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - begin) / 1000;
      if (opts.signal?.aborted || t >= total) return resolve();
      const index = project.scenes.findIndex((_, i) => t >= startTimes[i] && t < startTimes[i] + project.scenes[i].seconds);
      if (index !== playing) {
        if (playing >= 0) { const prev = project.scenes[playing]?.mediaUrl; const pm = prev ? clips.get(prev) : undefined; if (pm && isVideo(pm)) pm.pause(); }
        playing = index;
        const url = index >= 0 ? project.scenes[index].mediaUrl : null;
        const v = url ? clips.get(url) : undefined;
        if (v && isVideo(v)) { v.currentTime = 0; void v.play().catch(() => undefined); }
      }
      drawFrame(ctx, project, clips, t);
      opts.onProgress?.(Math.min(t, total), total);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  for (const v of clips.values()) if (isVideo(v)) v.pause();
  drawFrame(ctx, project, clips, Math.max(0, total - 0.05));
  if (!recorder) return null;
  await new Promise((r) => window.setTimeout(r, 250));
  recorder.stop();
  await stopped;
  if (opts.signal?.aborted) return null;
  return { blob: new Blob(chunks, { type }), type };
}
