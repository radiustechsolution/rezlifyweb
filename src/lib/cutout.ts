"use client";

import type { Placed } from "./book-cover";

/** Takes the background out of a photo of a person, inside the browser. Nothing is sent anywhere. */

export class CutoutError extends Error {}

/** Something that answers, for every pixel of a picture, how sure it is that the pixel belongs to a person (red channel, 0 to 255). */
export type MaskFn = (picture: HTMLCanvasElement) => Promise<CanvasImageSource & { width: number; height: number }>;

type Segmenter = {
  setOptions(o: { modelSelection: number }): void;
  onResults(cb: (r: { segmentationMask: CanvasImageSource & { width: number; height: number } }) => void): void;
  send(i: { image: HTMLCanvasElement }): Promise<void>;
};

const BASE = "/vendor/selfie";
let loading: Promise<Segmenter> | null = null;
let waiting: ((r: { segmentationMask: CanvasImageSource & { width: number; height: number } }) => void) | null = null;

/** Brings in the person-finding model the first time it is needed (about 6 MB, then the browser keeps it). */
function segmenter(): Promise<Segmenter> {
  loading ??= (async () => {
    await new Promise<void>((ok, bad) => {
      const s = document.createElement("script");
      s.src = `${BASE}/selfie_segmentation.js`;
      s.onload = () => ok();
      s.onerror = () => bad(new CutoutError("The cut-out tool could not be loaded. Check your connection and try again."));
      document.head.appendChild(s);
    });
    const Ctor = (window as unknown as { SelfieSegmentation?: new (c: { locateFile: (f: string) => string }) => Segmenter }).SelfieSegmentation;
    if (!Ctor) throw new CutoutError("The cut-out tool could not be started.");
    const seg = new Ctor({ locateFile: (f) => `${BASE}/${f}` });
    seg.setOptions({ modelSelection: 0 });
    seg.onResults((r) => waiting?.(r));
    return seg;
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

const realMask: MaskFn = async (picture) => {
  const seg = await segmenter();
  return new Promise((ok, bad) => {
    const timer = window.setTimeout(() => { waiting = null; bad(new CutoutError("The cut-out took too long. Try a smaller photo.")); }, 45000);
    waiting = (r) => { window.clearTimeout(timer); waiting = null; ok(r.segmentationMask); };
    seg.send({ image: picture }).catch((e) => { window.clearTimeout(timer); waiting = null; bad(new CutoutError(e instanceof Error ? e.message : "The cut-out failed.")); });
  });
};

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, bad) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => bad(new CutoutError("That photo could not be opened."));
    i.src = src;
  });

const smooth = (lo: number, hi: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};

export type CutResult = { cut: { src: string; w: number; h: number }; full: { src: string; w: number; h: number }; box: [number, number, number, number] };

/**
 * Finds the person in a photo and returns the photo with everything else see-through, trimmed to the person,
 * together with the whole photo (so the background can come back) and where the person sits in it.
 */
export async function cutOut(src: string, opts: { mask?: MaskFn; longest?: number } = {}): Promise<CutResult> {
  const img = await load(src);
  const scale = Math.min(1, (opts.longest ?? 1200) / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const photo = document.createElement("canvas");
  photo.width = w;
  photo.height = h;
  const pctx = photo.getContext("2d", { willReadFrequently: true });
  if (!pctx) throw new CutoutError("This browser can't prepare pictures.");
  pctx.drawImage(img, 0, 0, w, h);

  const found = await (opts.mask ?? realMask)(photo);

  // The answer, as a grey-scale picture the size of the photo, with a touch of softening along the edge.
  const m = document.createElement("canvas");
  m.width = w;
  m.height = h;
  const mctx = m.getContext("2d", { willReadFrequently: true });
  if (!mctx) throw new CutoutError("This browser can't prepare pictures.");
  mctx.imageSmoothingQuality = "high";
  if ("filter" in mctx) mctx.filter = "blur(1.2px)";
  mctx.drawImage(found, 0, 0, w, h);
  const mask = mctx.getImageData(0, 0, w, h).data;
  const px = pctx.getImageData(0, 0, w, h);
  const d = px.data;

  let minX = w, minY = h, maxX = -1, maxY = -1, covered = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = Math.round(smooth(0.45, 0.78, mask[i] / 255) * 255);
      d[i + 3] = a;
      if (a > 40) {
        covered++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || covered < w * h * 0.02) throw new CutoutError("We couldn't find a person in this photo. Try one where the face and shoulders are clear, or use the brush to paint the person in.");

  const pad = Math.round(Math.max(w, h) * 0.02);
  const bx = Math.max(0, minX - pad), by = Math.max(0, minY - pad);
  const bw = Math.min(w, maxX + pad + 1) - bx, bh = Math.min(h, maxY + pad + 1) - by;

  const out = document.createElement("canvas");
  out.width = bw;
  out.height = bh;
  const octx = out.getContext("2d");
  if (!octx) throw new CutoutError("This browser can't prepare pictures.");
  const whole = document.createElement("canvas");
  whole.width = w;
  whole.height = h;
  whole.getContext("2d")?.putImageData(px, 0, 0);
  octx.drawImage(whole, bx, by, bw, bh, 0, 0, bw, bh);

  // The full photo goes back to a plain JPEG so the background can return.
  const flat = document.createElement("canvas");
  flat.width = w;
  flat.height = h;
  flat.getContext("2d")?.drawImage(img, 0, 0, w, h);

  return {
    cut: { src: out.toDataURL("image/png"), w: bw, h: bh },
    full: { src: flat.toDataURL("image/jpeg", 0.9), w, h },
    box: [bx, by, bw, bh],
  };
}

/** A photo's placement after the cut-out: shows the cut-out, keeps the full photo to hand. */
export function withCutout(photo: Placed, r: CutResult): Placed {
  return { ...photo, src: r.cut.src, w: r.cut.w, h: r.cut.h, cut: true, alt: r.full, box: r.box, x: 0, y: 0, zoom: 1 };
}

/** Swaps the shown version of a photo with the other one (cut-out and full photo). */
export function swapCutout(photo: Placed): Placed {
  if (!photo.alt) return photo;
  return { ...photo, src: photo.alt.src, w: photo.alt.w, h: photo.alt.h, alt: { src: photo.src, w: photo.w, h: photo.h }, cut: !photo.cut };
}
