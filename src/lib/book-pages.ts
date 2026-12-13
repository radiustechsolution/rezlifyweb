/**
 * How a sermon book's pages look and where each page breaks. The six designs are described here; the same
 * description draws the preview in the browser. (The PDF made on the server follows the same designs.)
 */

export type DesignKey = "classic" | "modern" | "study" | "devotional" | "bold" | "booklet";
export type BookSettings = { accent: string; font: "auto" | "serif" | "sans"; size: 0 | 1 | 2; /** What the book is, so the AI knows what to do with it. */ kind?: "general" | "memoir" | "teaching" | "sermon" };
export type BookChapter = { id: string; title: string; body: string };

/** 6 by 9 inch page (the same shape as the cover), drawn 420 wide. Text sizes below are in the same units, so 10.5 here is 10.5 pt on paper. */
export const PAGE_W = 420;
export const PAGE_H = 630;

export const BOOK_DESIGNS: { key: DesignKey; label: string; note: string }[] = [
  { key: "classic", label: "Classic", note: "Centred headings, raised first letter, justified text" },
  { key: "modern", label: "Modern", note: "Clean sans-serif with a colour bar" },
  { key: "study", label: "Study guide", note: "Text with a ruled notes column" },
  { key: "devotional", label: "Devotional", note: "Warm paper, centred, gentle" },
  { key: "bold", label: "Bold header", note: "A coloured band opens each chapter" },
  { key: "booklet", label: "Booklet", note: "Two columns, compact" },
];

export const ACCENTS = ["#2f6f8f", "#1f3a4d", "#3f5f4a", "#7a4e3a", "#5b4a7d", "#8a6d2f", "#9b3d3d", "#2b2b2b"];
export const SIZE_LABELS = ["Small", "Medium", "Large"] as const;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

type Cfg = {
  font: "serif" | "sans";
  pad: [number, number, number, number]; // top, right, bottom, left (page edges to text)
  cols: 1 | 2;
  bodyShare: number; // part of the text width the words use (the rest is a notes column)
  justify: boolean;
  dropcap: boolean;
  paper: string;
  gap: number; // space after a paragraph, as a share of the line
  indent: boolean;
};

const CFG: Record<DesignKey, Cfg> = {
  classic: { font: "serif", pad: [54, 46, 64, 46], cols: 1, bodyShare: 1, justify: true, dropcap: true, paper: "#ffffff", gap: 0.55, indent: false },
  modern: { font: "sans", pad: [54, 48, 64, 48], cols: 1, bodyShare: 1, justify: false, dropcap: false, paper: "#ffffff", gap: 0.7, indent: false },
  study: { font: "sans", pad: [50, 34, 64, 46], cols: 1, bodyShare: 0.64, justify: false, dropcap: false, paper: "#ffffff", gap: 0.7, indent: false },
  devotional: { font: "serif", pad: [58, 52, 66, 52], cols: 1, bodyShare: 1, justify: false, dropcap: false, paper: "#faf8f3", gap: 0.8, indent: false },
  bold: { font: "sans", pad: [44, 46, 64, 46], cols: 1, bodyShare: 1, justify: false, dropcap: false, paper: "#ffffff", gap: 0.7, indent: false },
  booklet: { font: "serif", pad: [48, 32, 58, 32], cols: 2, bodyShare: 1, justify: true, dropcap: false, paper: "#ffffff", gap: 0.4, indent: true },
};

export const designPaper = (d: DesignKey) => CFG[d].paper;
export const designHasNotes = (d: DesignKey) => CFG[d].bodyShare < 1;
export const FOLIO_ZONE = 40;

const BODY = [9.6, 10.5, 11.8];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Geometry of the box the words flow in. */
export function textBox(design: DesignKey) {
  const c = CFG[design];
  const w = PAGE_W - c.pad[1] - c.pad[3];
  return { left: c.pad[3], top: c.pad[0], width: w, height: PAGE_H - c.pad[0] - c.pad[2], words: w * c.bodyShare, cols: c.cols };
}

export function fontFamily(design: DesignKey, s: BookSettings) {
  return (s.font === "auto" || !s.font ? CFG[design].font : s.font) === "sans" ? SANS : SERIF;
}

type Style = { design: DesignKey; s: BookSettings; size: number; lh: number };
const styleOf = (design: DesignKey, s: BookSettings): Style => {
  const size = BODY[s.size] ?? BODY[1];
  return { design, s, size, lh: size * 1.55 };
};

function pHtml(st: Style, text: string, first = false): string {
  const c = CFG[st.design];
  const a = st.s.accent;
  let inner = esc(text);
  if (first && c.dropcap && text.length > 1) {
    inner = `<span style="font-size:1.7em;line-height:0;color:${a}">${esc(text[0])}</span>${esc(text.slice(1))}`;
  }
  const indent = c.indent && !first ? `text-indent:${st.size * 1.2}px;` : "";
  return `<p style="margin:0 0 ${st.lh * c.gap}px;${indent}text-align:${c.justify ? "justify" : "left"};hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word">${inner}</p>`;
}

/** The opening of a chapter, in each design. */
function headHtml(st: Style, n: number, title: string): string {
  const a = st.s.accent;
  const t = esc(title || `Chapter ${n}`);
  const c = CFG[st.design];
  const w = textBox(st.design).words;
  switch (st.design) {
    case "classic":
      return `<div style="text-align:center;margin:0 0 ${st.lh * 1.6}px"><div style="font-size:${st.size * 0.75}px;letter-spacing:.22em;color:${a};margin-bottom:${st.lh * 0.5}px">CHAPTER ${n}</div><div style="font-size:${st.size * 2}px;line-height:1.2;color:#1c1c1c">${t}</div><div style="width:28px;height:1px;background:${a};margin:${st.lh * 0.8}px auto 0"></div></div>`;
    case "modern":
      return `<div style="margin:0 0 ${st.lh * 1.5}px"><div style="font-size:${st.size * 0.8}px;color:#8a8f98;margin-bottom:${st.lh * 0.3}px">${String(n).padStart(2, "0")}</div><div style="font-size:${st.size * 2.1}px;line-height:1.15;font-weight:600;color:#1c1c1c">${t}</div><div style="width:34px;height:3px;background:${a};margin-top:${st.lh * 0.7}px"></div></div>`;
    case "study":
      return `<div style="margin:0 0 ${st.lh * 1.3}px;width:${w}px"><div style="font-size:${st.size * 0.75}px;letter-spacing:.16em;color:${a};margin-bottom:${st.lh * 0.3}px">SESSION ${n}</div><div style="font-size:${st.size * 1.7}px;line-height:1.2;font-weight:600;color:#1c1c1c">${t}</div><div style="height:1px;background:#d6d9de;margin-top:${st.lh * 0.6}px"></div></div>`;
    case "devotional":
      return `<div style="text-align:center;margin:0 0 ${st.lh * 1.5}px"><div style="font-size:${st.size * 0.9}px;color:${a};margin-bottom:${st.lh * 0.3}px">Day ${n}</div><div style="font-size:${st.size * 1.8}px;line-height:1.25;font-style:italic;color:#2a2a2a">${t}</div><div style="color:${a};margin-top:${st.lh * 0.5}px;letter-spacing:.4em">&#183; &#183; &#183;</div></div>`;
    case "bold":
      return `<div style="margin:-${c.pad[0]}px -${c.pad[1]}px ${st.lh * 1.5}px -${c.pad[3]}px;padding:${c.pad[0] + st.lh * 0.6}px ${c.pad[1]}px ${st.lh * 1.1}px ${c.pad[3]}px;background:${a};color:#fff"><div style="font-size:${st.size * 0.75}px;letter-spacing:.2em;opacity:.8;margin-bottom:${st.lh * 0.3}px">PART ${n}</div><div style="font-size:${st.size * 1.9}px;line-height:1.15;font-weight:600">${t}</div></div>`;
    case "booklet":
      return `<div style="column-span:all;text-align:center;margin:0 0 ${st.lh * 0.9}px;padding-bottom:${st.lh * 0.5}px;border-bottom:1px solid #cfcfcf"><div style="font-size:${st.size * 1.5}px;line-height:1.2;color:#1c1c1c">${t}</div></div>`;
  }
}

type Block = { html: string; text?: string; make?: (t: string) => string };

/* ------------------------------ measuring ------------------------------ */

/** The style of the box the words flow in. The preview and the measuring use the very same one. */
export function bodyCss(design: DesignKey, s: BookSettings): string {
  const st = styleOf(design, s);
  const tb = textBox(design);
  const cols = tb.cols === 2 ? `height:${tb.height}px;column-count:2;column-gap:20px;column-fill:auto;` : "";
  return `width:${tb.words}px;display:flow-root;font-family:${fontFamily(design, s)};font-size:${st.size}px;line-height:${st.lh}px;color:#222;${cols}`;
}

type Measurer = { box: HTMLDivElement; fits: () => boolean; done: () => void };

function measurer(st: Style): Measurer {
  const tb = textBox(st.design);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none";
  host.lang = "en";
  const box = document.createElement("div");
  box.style.cssText = bodyCss(st.design, st.s);
  host.appendChild(box);
  document.body.appendChild(host);
  return {
    box,
    fits: () => (tb.cols === 2 ? box.scrollWidth <= box.clientWidth + 1 : box.getBoundingClientRect().height <= tb.height + 0.5),
    done: () => host.remove(),
  };
}

/** Pours blocks onto pages. A paragraph that does not fit is cut at the last word that does. */
function pour(blocks: Block[], st: Style, maxPages = Infinity): string[] {
  const m = measurer(st);
  const pages: string[] = [];
  let used = 0;
  const flush = () => {
    pages.push(m.box.innerHTML);
    m.box.innerHTML = "";
    used = 0;
  };
  try {
    for (const b of blocks) {
      let cur: Block | null = b;
      let guard = 0;
      while (cur && pages.length < maxPages && guard++ < 400) {
        m.box.insertAdjacentHTML("beforeend", cur.html);
        if (m.fits()) {
          used++;
          cur = null;
          break;
        }
        m.box.lastElementChild?.remove();
        if (!cur.text || !cur.make) {
          if (used === 0) { m.box.insertAdjacentHTML("beforeend", cur.html); used++; cur = null; break; }
          flush();
          continue;
        }
        const words: string[] = cur.text.split(/\s+/);
        let lo = 0;
        let hi = words.length - 1;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          m.box.insertAdjacentHTML("beforeend", cur.make(words.slice(0, mid).join(" ")));
          const ok = m.fits();
          m.box.lastElementChild?.remove();
          if (ok) lo = mid;
          else hi = mid - 1;
        }
        if (lo === 0) {
          if (used === 0) lo = 1;
          else { flush(); continue; }
        }
        m.box.insertAdjacentHTML("beforeend", cur.make(words.slice(0, lo).join(" ")));
        used++;
        flush();
        cur = { ...cur, text: words.slice(lo).join(" "), html: cur.make(words.slice(lo).join(" ")) };
      }
      if (pages.length >= maxPages) break;
    }
    if (used > 0 && pages.length < maxPages) flush();
  } finally {
    m.done();
  }
  return pages;
}

export type BookPageSpec = { html: string; chapter: number; folio: number; opening: boolean };

export type PagedBook = { pages: BookPageSpec[]; contents: string[]; starts: { title: string; folio: number }[] };

const paragraphs = (body: string) => body.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);

/** Lays the whole book out. */
export function paginateBook(input: { design: DesignKey; settings: BookSettings; chapters: BookChapter[] }, opts: { maxPages?: number } = {}): PagedBook {
  if (typeof document === "undefined") return { pages: [], contents: [], starts: [] };
  const st = styleOf(input.design, input.settings);
  const pages: BookPageSpec[] = [];
  const starts: PagedBook["starts"] = [];
  const max = opts.maxPages ?? Infinity;
  input.chapters.forEach((ch, i) => {
    if (pages.length >= max) return;
    const blocks: Block[] = [{ html: headHtml(st, i + 1, ch.title) }];
    paragraphs(ch.body).forEach((p, k) => {
      const first = k === 0;
      if (p.startsWith("> ")) {
        blocks.push({ html: quoteHtml(st, p.slice(2)) });
        return;
      }
      blocks.push({ html: pItem(st, p, first), text: p, make: (t) => pItem(st, t, false) });
    });
    const out = pour(blocks, st, max - pages.length);
    starts.push({ title: ch.title || `Chapter ${i + 1}`, folio: pages.length + 1 });
    out.forEach((html, k) => pages.push({ html, chapter: i, folio: pages.length + 1, opening: k === 0 }));
  });
  return { pages, contents: opts.maxPages ? [] : contentsPages(st, starts), starts };
}

const pItem = (st: Style, text: string, first: boolean) => pHtml(st, text, first);

/** A line the author marked to be quoted: set apart with a bar in the accent colour. */
function quoteHtml(st: Style, text: string): string {
  return `<blockquote style="margin:${st.lh * 0.5}px 0 ${st.lh * 0.8}px;padding:0 0 0 ${st.size * 1.1}px;border-left:2px solid ${st.s.accent};font-style:italic;text-align:left;color:#333">${esc(text)}</blockquote>`;
}

function contentsPages(st: Style, starts: PagedBook["starts"]): string[] {
  if (starts.length === 0) return [];
  const a = st.s.accent;
  const head = `<div style="text-align:${st.design === "modern" || st.design === "study" || st.design === "bold" ? "left" : "center"};margin:0 0 ${st.lh * 1.6}px;${st.design === "booklet" ? "column-span:all;" : ""}"><div style="font-size:${st.size * 1.9}px;line-height:1.2;${st.design === "devotional" ? "font-style:italic;" : ""}color:#1c1c1c">Contents</div><div style="width:30px;height:${st.design === "modern" ? 3 : 1}px;background:${a};margin:${st.lh * 0.6}px ${st.design === "classic" || st.design === "devotional" ? "auto" : "0"} 0"></div></div>`;
  const rows: Block[] = starts.map((s, i) => ({
    html: `<div style="display:flex;align-items:baseline;gap:8px;margin:0 0 ${st.lh * 0.55}px;break-inside:avoid"><span style="color:${a};min-width:${st.size * 1.6}px">${i + 1}</span><span style="flex:1;border-bottom:1px dotted #bbb;padding-bottom:1px">${esc(s.title)}</span><span style="color:#777">${s.folio}</span></div>`,
  }));
  return pour([{ html: head }, ...rows], st);
}

/* --------------------------- splitting a pasted sermon --------------------------- */

const WORDNUM = "one|two|three|four|five|six|seven|eight|nine|ten";
const LABELLED = new RegExp(`^(chapter|part|point|section|session|day|lesson|week|step|principle)\\s+(\\d{1,2}|[ivxl]{1,6}|${WORDNUM})\\b[\\s:.\\-–—]*(.*)$`, "i");
const NUMBERED = /^(\d{1,2})[.)]\s+(\S.{0,78})$/;

function asHeading(line: string): string | null {
  const t = line.trim();
  if (!t || t.length > 90) return null;
  const md = t.match(/^#{1,3}\s+(.+)$/);
  if (md) return md[1].trim();
  const lab = t.match(LABELLED);
  if (lab && t.split(/\s+/).length <= 12 && !/[.!?]$/.test(lab[3] || "")) return (lab[3] || "").trim() || `${lab[1][0].toUpperCase()}${lab[1].slice(1).toLowerCase()} ${lab[2]}`;
  const num = t.match(NUMBERED);
  if (num && !/[.,;:!?]$/.test(num[2]) && num[2].split(/\s+/).length <= 10) return num[2].trim();
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 4 && t === t.toUpperCase() && t.split(/\s+/).length <= 10 && !/[.!?]$/.test(t)) return t.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return null;
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** Cleans pasted text into paragraphs separated by one blank line. */
export function tidyText(raw: string): string {
  let t = raw.replace(/\r\n?/g, "\n").replace(/ /g, " ").replace(/[ \t]+\n/g, "\n").trim();
  if (!/\n\s*\n/.test(t)) t = t.replace(/\n+/g, "\n\n");
  return t.replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ");
}

/** Cuts pasted text into chapters at its headings. Without headings it is one chapter. */
export function splitIntoChapters(raw: string, fallbackTitle = ""): BookChapter[] {
  const text = tidyText(raw);
  if (!text) return [];
  const paras = text.split(/\n\n/);
  const out: { title: string; body: string[] }[] = [];
  let cur: { title: string; body: string[] } | null = null;
  let found = 0;
  for (const p of paras) {
    const lines = p.split("\n");
    const head = lines.length === 1 ? asHeading(lines[0]) : null;
    if (head) {
      found++;
      cur = { title: head, body: [] };
      out.push(cur);
    } else {
      if (!cur) {
        cur = { title: "", body: [] };
        out.push(cur);
      }
      cur.body.push(p.replace(/\n/g, " "));
    }
  }
  if (found < 2) return [{ id: newId(), title: fallbackTitle, body: paras.map((p) => p.replace(/\n/g, " ")).join("\n\n") }];
  return out
    .filter((c) => c.body.join("").length > 0)
    .map((c, i) => ({ id: newId(), title: c.title || (i === 0 ? "Introduction" : ""), body: c.body.join("\n\n") }));
}

export const newChapter = (title = ""): BookChapter => ({ id: newId(), title, body: "" });

export const SAMPLE_CHAPTER: BookChapter = {
  id: "sample",
  title: "Walking in grace",
  body: "The grace of God is not a reward for the faithful but a gift to the weary. We come as we are, and we are received.\n\nPaul writes to people who knew failure well, and he does not hide it. He names it, then points past it. The road ahead is not earned; it is given.\n\nSo we walk, not because we have earned the road, but because it was laid for us. Every step is an answer to a welcome that came first.\n\nGrace does not make us careless. It makes us grateful, and gratitude is the strongest reason there is to follow.",
};
