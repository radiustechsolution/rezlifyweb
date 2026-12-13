"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BookCover } from "./BookCover";
import { coverColours, fontOf, loadCoverFonts, type CoverSpec } from "@/lib/book-cover";
import { PAGE_H, PAGE_W, bodyCss, designHasNotes, designPaper, fontFamily, paginateBook, textBox, type BookChapter, type BookSettings, type DesignKey } from "@/lib/book-pages";
import type { BookBack } from "@/lib/sermon-books";

/** Brings in the cover fonts once and re-draws when they arrive. */
export function useCoverFonts(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    void loadCoverFonts().then(() => live && setN((x) => x + 1));
    return () => { live = false; };
  }, []);
  return n;
}

/** A box that says how wide it is. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

type BookFacts = { title: string; subtitle: string; author: string };

/** A page drawn at its true size, then shrunk to fit. */
function Sheet({ scale, paper, children }: { scale: number; paper: string; children: React.ReactNode }) {
  return (
    <div style={{ width: PAGE_W * scale, height: PAGE_H * scale }} className="relative overflow-hidden border border-line bg-white shadow-sm">
      <div style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${scale})`, transformOrigin: "top left", background: paper, position: "absolute", left: 0, top: 0 }}>{children}</div>
    </div>
  );
}

function Words({ html, design, settings }: { html: string; design: DesignKey; settings: BookSettings }) {
  const tb = textBox(design);
  return (
    <div style={{ position: "absolute", left: tb.left, top: tb.top, width: tb.width, height: tb.height }} lang="en">
      <div ref={(el) => { if (el) el.style.cssText = bodyCss(design, settings); }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function PageView({ html, folio, opening, design, settings, title, scale }: { html: string; folio?: number; opening?: boolean; design: DesignKey; settings: BookSettings; title: string; scale: number }) {
  const a = settings.accent;
  const tb = textBox(design);
  const fam = fontFamily(design, settings);
  const small: React.CSSProperties = { position: "absolute", fontFamily: fam, fontSize: 8.5, color: "#7a7f87" };
  return (
    <Sheet scale={scale} paper={designPaper(design)}>
      {design === "bold" && !opening && <div style={{ position: "absolute", left: 0, top: 0, width: PAGE_W, height: 7, background: a }} />}
      {design === "classic" && !opening && <div style={{ ...small, top: 26, left: 0, width: PAGE_W, textAlign: "center", fontStyle: "italic" }}>{title}</div>}
      {design === "modern" && !opening && <div style={{ ...small, top: 26, left: tb.left }}>{title}</div>}
      {design === "booklet" && !opening && <div style={{ ...small, top: 22, left: 0, width: PAGE_W, textAlign: "center", letterSpacing: ".12em" }}>{title.toUpperCase()}</div>}
      {designHasNotes(design) && (
        <div style={{ position: "absolute", left: tb.left + tb.words + 14, top: tb.top, width: tb.width - tb.words - 14, height: tb.height }}>
          <div style={{ fontFamily: fam, fontSize: 8, letterSpacing: ".16em", color: a, marginBottom: 6 }}>NOTES</div>
          <div style={{ height: tb.height - 20, backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 17px, #dcdfe4 17px, #dcdfe4 18px)" }} />
        </div>
      )}
      <Words html={html} design={design} settings={settings} />
      {folio !== undefined && (
        <div style={{ ...small, bottom: 28, left: 0, width: PAGE_W, textAlign: design === "modern" || design === "study" || design === "bold" ? "right" : "center", paddingRight: design === "modern" || design === "study" || design === "bold" ? tb.left : 0, color: design === "bold" ? a : "#7a7f87" }}>
          {design === "devotional" ? `— ${folio} —` : folio}
        </div>
      )}
    </Sheet>
  );
}

function TitlePage({ facts, design, settings, scale }: { facts: BookFacts; design: DesignKey; settings: BookSettings; scale: number }) {
  const fam = fontFamily(design, settings);
  const left = design === "modern" || design === "study" || design === "bold";
  return (
    <Sheet scale={scale} paper={designPaper(design)}>
      <div style={{ position: "absolute", inset: 0, padding: "150px 56px 0", textAlign: left ? "left" : "center", fontFamily: fam, color: "#1c1c1c" }}>
        <div style={{ fontSize: 30, lineHeight: 1.15, fontWeight: left ? 600 : 400, fontStyle: design === "devotional" ? "italic" : "normal" }}>{facts.title || "Untitled"}</div>
        <div style={{ width: 40, height: left ? 3 : 1, background: settings.accent, margin: left ? "22px 0" : "22px auto" }} />
        {facts.subtitle && <div style={{ fontSize: 13, color: "#555", lineHeight: 1.5 }}>{facts.subtitle}</div>}
        {facts.author && <div style={{ position: "absolute", left: 56, right: 56, bottom: 90, fontSize: 11, letterSpacing: ".16em", color: "#444" }}>{facts.author.toUpperCase()}</div>}
      </div>
    </Sheet>
  );
}

export function BackCoverPage({ spec, back, scale }: { spec: CoverSpec; back: BookBack; scale: number }) {
  const c = coverColours(spec);
  const tf = fontOf(spec.titleFont);
  const bf = fontOf(spec.bodyFont);
  const has = back.blurb || back.bio || back.church || back.link;
  return (
    <div style={{ width: 600 * scale, height: 900 * scale }} className="relative overflow-hidden border border-line shadow-sm">
      <div style={{ width: 600, height: 900, transform: `scale(${scale})`, transformOrigin: "top left", background: c.bg, color: c.ink, position: "absolute", left: 0, top: 0, padding: "90px 64px", fontFamily: bf.family }}>
        {spec.background && <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${spec.background.src})`, backgroundSize: "cover", backgroundPosition: "center", opacity: 0.25 }} />}
        <div style={{ position: "relative" }}>
          <div style={{ width: 44, height: 3, background: c.accent, marginBottom: 28 }} />
          {back.blurb ? <p style={{ fontFamily: tf.family, fontSize: 21, lineHeight: 1.5, margin: "0 0 36px" }}>{back.blurb}</p> : <p style={{ fontSize: 14, opacity: 0.5, margin: "0 0 36px" }}>The words about this book go here.</p>}
          {back.bio && (
            <>
              <div style={{ fontSize: 11, letterSpacing: ".22em", color: c.accent, marginBottom: 10 }}>ABOUT THE AUTHOR</div>
              <p style={{ fontSize: 14, lineHeight: 1.65, margin: "0 0 30px", opacity: 0.9 }}>{back.bio}</p>
            </>
          )}
          {!has && <p style={{ fontSize: 13, opacity: 0.45 }}>Add the blurb, a short bio and your church in the Back cover tab.</p>}
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 70, fontSize: 13, lineHeight: 1.6 }}>
          {back.church && <div style={{ fontWeight: 600, letterSpacing: ".06em" }}>{back.church}</div>}
          {back.link && <div style={{ opacity: 0.75 }}>{back.link}</div>}
        </div>
      </div>
    </div>
  );
}

export type PreviewBook = { title: string; subtitle: string | null; author: string | null; design: DesignKey; settings: BookSettings; chapters: BookChapter[]; back: BookBack };

/** The whole book laid out: cover, title page, contents, every page, back cover. */
export function BookPreview({ book, cover }: { book: PreviewBook; cover: CoverSpec }) {
  useCoverFonts();
  const [ref, width] = useWidth<HTMLDivElement>();
  const key = useDeferredValue(JSON.stringify({ d: book.design, s: book.settings, c: book.chapters }));
  const paged = useMemo(() => {
    const k = JSON.parse(key) as { d: DesignKey; s: BookSettings; c: BookChapter[] };
    return paginateBook({ design: k.d, settings: k.s, chapters: k.c });
  }, [key]);

  const cols = width >= 760 ? 3 : width >= 480 ? 2 : 1;
  const gap = 16;
  const pageW = width > 0 ? Math.floor((width - gap * (cols - 1)) / cols) : 0;
  const scale = pageW / PAGE_W;
  const facts: BookFacts = { title: book.title, subtitle: book.subtitle ?? "", author: book.author ?? "" };
  const empty = paged.pages.length === 0;

  const item = (label: string, node: React.ReactNode, k: string) => (
    <figure key={k} className="m-0 flex flex-col items-center gap-1.5">
      {node}
      <figcaption className="text-[12px] text-muted">{label}</figcaption>
    </figure>
  );

  return (
    <div ref={ref} className="w-full">
      {pageW > 0 && (
        <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${cols}, ${pageW}px)`, gap }}>
          {item("Cover", <div style={{ width: pageW, height: pageW * 1.5 }} className="overflow-hidden border border-line shadow-sm"><BookCover spec={cover} className="block h-full w-full" /></div>, "cover")}
          {item("Title page", <TitlePage facts={facts} design={book.design} settings={book.settings} scale={scale} />, "title")}
          {paged.contents.map((html, i) => item(i === 0 ? "Contents" : "Contents, continued", <PageView html={html} design={book.design} settings={book.settings} title={book.title} scale={scale} />, `toc${i}`))}
          {paged.pages.map((p) => item(`Page ${p.folio}`, <PageView html={p.html} folio={p.folio} opening={p.opening} design={book.design} settings={book.settings} title={book.title} scale={scale} />, `p${p.folio}`))}
          {item("Back cover", <BackCoverPage spec={cover} back={book.back} scale={pageW / 600} />, "back")}
        </div>
      )}
      {empty && <p className="mt-6 text-center text-sm text-muted">Add your sermon text in the Write tab and its pages appear here.</p>}
    </div>
  );
}

/** One page of the first chapter in a design, small, for choosing between designs. */
export function DesignThumb({ design, settings, chapters, width }: { design: DesignKey; settings: BookSettings; chapters: BookChapter[]; width: number }) {
  const key = JSON.stringify({ design, settings, chapters: chapters.slice(0, 1).map((c) => ({ ...c, body: c.body.slice(0, 1800) })) });
  const html = useMemo(() => {
    const k = JSON.parse(key) as { design: DesignKey; settings: BookSettings; chapters: BookChapter[] };
    const first = k.chapters[0];
    const src = first && first.body.trim().length > 60 ? first : null;
    const sample = src ?? { id: "s", title: "Walking in grace", body: "The grace of God is not a reward for the faithful but a gift to the weary. We come as we are, and we are received.\n\nPaul writes to people who knew failure well, and he does not hide it. He names it, then points past it. The road ahead is not earned; it is given.\n\nSo we walk, not because we have earned the road, but because it was laid for us." };
    const r = paginateBook({ design: k.design, settings: k.settings, chapters: [sample] }, { maxPages: 1 });
    return r.pages[0]?.html ?? "";
  }, [key]);
  return <PageView html={html} folio={1} opening design={design} settings={settings} title="" scale={width / PAGE_W} />;
}
