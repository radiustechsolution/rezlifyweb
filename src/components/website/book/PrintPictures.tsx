"use client";

import { useRef, useState } from "react";
import { loadCoverFonts, type CoverSpec } from "@/lib/book-cover";
import { coverToJpeg } from "@/lib/cover-render";
import { downloadBookPdf, savePrintPictures, type BookBack } from "@/lib/sermon-books";
import { BackCover, backFontKeys } from "./BackCover";
import { BookCover } from "./BookCover";
import { smallButton } from "./BookFrame";

type Made = { front: string; back: string; fonts: boolean };

/** Makes the finished front and back cover pictures (the ones the PDF is printed from) and keeps them with the book. */
export function PrintPictures({ bookId, title, cover, back, already, paid, beforeDownload, onDone }: { bookId: number; title: string; cover: CoverSpec; back: BookBack; already: boolean; paid: boolean; beforeDownload?: () => Promise<void>; onDone: () => void }) {
  const front = useRef<HTMLDivElement>(null);
  const rear = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const fileName = title.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60) || "Book";

  async function make(thenDownload = false) {
    const f = front.current?.querySelector("svg");
    const r = rear.current?.querySelector("svg");
    if (!f || !r) return;
    setBusy(true);
    setError("");
    try {
      if (thenDownload) await beforeDownload?.();
      await loadCoverFonts();
      const a = await coverToJpeg(f as SVGSVGElement, [cover.titleFont, cover.bodyFont]);
      const b = await coverToJpeg(r as SVGSVGElement, backFontKeys(cover));
      await savePrintPictures(bookId, a.data, b.data);
      setMade({ front: a.data, back: b.data, fonts: a.fontsEmbedded && b.fontsEmbedded });
      onDone();
      if (thenDownload) await downloadBookPdf(bookId, title);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The print pictures could not be made.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-[14px] border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="m-0 text-[15px] font-extrabold">{paid ? "PDF and print covers" : "Print covers"}</h2>
          <p className="m-0 text-[13px] text-muted">The PDF uses these two pictures for its first and last pages. Make them again after you change the cover or back cover. {paid ? "Download PDF makes them fresh for you first." : "Publish the book to download its PDF."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void make()} disabled={busy} className={smallButton}>{busy ? "Working…" : already || made ? "Make them again" : "Make print covers"}</button>
          {paid && <button type="button" onClick={() => void make(true)} disabled={busy} className="inline-flex h-9 items-center justify-center rounded-[10px] bg-brand-500 px-3 text-[13px] font-bold text-white hover:opacity-90 disabled:opacity-50">{busy ? "Working…" : "Download PDF"}</button>}
        </div>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
      {made && (
        <>
          <div className="flex flex-wrap gap-4">
            {[made.front, made.back].map((src, i) => (
              <div key={i} className="space-y-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={i === 0 ? "Print front cover" : "Print back cover"} className="h-48 w-auto rounded-[4px] border border-line-strong" />
                <a href={src} download={`${fileName} ${i === 0 ? "front cover" : "back cover"}.jpg`} className={`${smallButton} no-underline`}>{i === 0 ? "Download front cover" : "Download back cover"}</a>
              </div>
            ))}
          </div>
          <p className="m-0 text-[13px] text-muted">Saved for the PDF.{!made.fonts && " The cover's special letter styles could not be copied in, so plain letters were used. Check your connection and make them again."}</p>
        </>
      )}
      {!made && already && <p className="m-0 text-[13px] text-muted">Print covers were made before.</p>}
      <div ref={front} aria-hidden="true" style={{ position: "absolute", left: -10000, top: 0, width: 600 }}><BookCover spec={cover} className="block w-full" /></div>
      <div ref={rear} aria-hidden="true" style={{ position: "absolute", left: -10000, top: 0, width: 600 }}><BackCover spec={cover} back={back} className="block w-full" /></div>
    </section>
  );
}
