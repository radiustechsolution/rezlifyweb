"use client";

import { useRef, useState } from "react";
import { loadCoverFonts, type CoverSpec } from "@/lib/book-cover";
import { coverToJpeg } from "@/lib/cover-render";
import { savePrintPictures, type BookBack } from "@/lib/sermon-books";
import { BackCover, backFontKeys } from "./BackCover";
import { BookCover } from "./BookCover";
import { smallButton } from "./BookFrame";

type Made = { front: string; back: string; fonts: boolean };

/** Makes the finished front and back cover pictures (the ones the PDF is printed from) and keeps them with the book. */
export function PrintPictures({ bookId, cover, back, already, onDone }: { bookId: number; cover: CoverSpec; back: BookBack; already: boolean; onDone: () => void }) {
  const front = useRef<HTMLDivElement>(null);
  const rear = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");

  async function make() {
    const f = front.current?.querySelector("svg");
    const r = rear.current?.querySelector("svg");
    if (!f || !r) return;
    setBusy(true);
    setError("");
    try {
      await loadCoverFonts();
      const a = await coverToJpeg(f as SVGSVGElement, [cover.titleFont, cover.bodyFont]);
      const b = await coverToJpeg(r as SVGSVGElement, backFontKeys(cover));
      await savePrintPictures(bookId, a.data, b.data);
      setMade({ front: a.data, back: b.data, fonts: a.fontsEmbedded && b.fontsEmbedded });
      onDone();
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
          <h2 className="m-0 text-[15px] font-extrabold">Print covers</h2>
          <p className="m-0 text-[13px] text-muted">The PDF uses these two pictures for its first and last pages. Make them again after you change the cover or back cover.</p>
        </div>
        <button type="button" onClick={() => void make()} disabled={busy} className={smallButton}>{busy ? "Making…" : already || made ? "Make them again" : "Make print covers"}</button>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
      {made && (
        <>
          <div className="flex gap-3">
            {[made.front, made.back].map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt={i === 0 ? "Print front cover" : "Print back cover"} className="h-48 w-auto rounded-[4px] border border-line-strong" />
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
