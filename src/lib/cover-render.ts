"use client";

import { COVER_FONTS, type CoverFont } from "./book-cover";

/**
 * Turns the cover (an SVG on the page) into a finished picture for the PDF. A picture made from an SVG cannot reach
 * the web fonts or the other pictures on the page, so both are copied into it first.
 */

const blobToData = (b: Blob) =>
  new Promise<string>((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => bad(new Error("A picture could not be read."));
    r.readAsDataURL(b);
  });

const faceCache = new Map<string, string>();

/** The @font-face rules for one web font, with the font files inside them. Empty text when they cannot be fetched. */
async function faceCss(font: CoverFont): Promise<string> {
  if (!font.web) return "";
  const hit = faceCache.get(font.web);
  if (hit !== undefined) return hit;
  try {
    const res = await fetch(`https://fonts.googleapis.com/css2?family=${font.web}&display=swap`);
    if (!res.ok) throw new Error("fonts");
    const css = await res.text();
    // Keep the letters English and Yoruba need (latin and latin-ext); the other alphabets are not used.
    const blocks = css.split(/(?=\/\*\s*[\w-]+\s*\*\/)/).filter((b) => /\/\*\s*latin(-ext)?\s*\*\//.test(b) || !/\/\*\s*[\w-]+\s*\*\//.test(b));
    const out: string[] = [];
    for (const block of blocks) {
      const m = /url\((https:[^)]+)\)/.exec(block);
      if (!m) continue;
      const file = await fetch(m[1]);
      if (!file.ok) throw new Error("font file");
      out.push(block.replace(m[0], `url(${await blobToData(await file.blob())})`).replace(/\/\*[^*]*\*\//g, ""));
    }
    const text = out.join("\n");
    faceCache.set(font.web, text);
    return text;
  } catch {
    faceCache.set(font.web, "");
    return "";
  }
}

export type PrintPicture = { data: string; fontsEmbedded: boolean };

/** Copies the cover's pictures into it as data, and returns its text. */
async function selfContained(svg: SVGSVGElement, w: number, h: number, css: string): Promise<string> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  for (const img of Array.from(copy.querySelectorAll("image"))) {
    const href = img.getAttribute("href") ?? img.getAttributeNS("http://www.w3.org/1999/xlink", "href") ?? "";
    if (!href || href.startsWith("data:")) continue;
    const res = await fetch(href);
    if (!res.ok) throw new Error("A picture on the cover could not be loaded.");
    const data = await blobToData(await res.blob());
    img.setAttribute("href", data);
    img.removeAttributeNS("http://www.w3.org/1999/xlink", "href");
  }
  if (css) {
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    copy.insertBefore(style, copy.firstChild);
  }
  return new XMLSerializer().serializeToString(copy);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Draws a cover SVG as a JPEG of the given pixel size. */
export async function coverToJpeg(svg: SVGSVGElement, fontKeys: string[], size = { w: 1200, h: 1800 }, quality = 0.92): Promise<PrintPicture> {
  const fonts = Array.from(new Set(fontKeys)).map((k) => COVER_FONTS.find((f) => f.key === k)).filter((f): f is CoverFont => !!f);
  const faces = await Promise.all(fonts.map(faceCss));
  const fontsEmbedded = fonts.every((f, i) => !f.web || faces[i] !== "");
  const text = await selfContained(svg, size.w, size.h, faces.join("\n"));

  const img = new Image();
  await new Promise<void>((ok, bad) => {
    img.onload = () => ok();
    img.onerror = () => bad(new Error("The cover could not be drawn."));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  });
  const canvas = document.createElement("canvas");
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't prepare pictures.");
  // The first drawing makes the browser read the fonts inside the picture; the second one uses them.
  ctx.drawImage(img, 0, 0, size.w, size.h);
  await wait(120);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.w, size.h);
  ctx.drawImage(img, 0, 0, size.w, size.h);
  return { data: canvas.toDataURL("image/jpeg", quality), fontsEmbedded };
}
