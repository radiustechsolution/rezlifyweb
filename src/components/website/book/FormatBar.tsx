"use client";

import { useState, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { fillVerses } from "@/lib/book-verses";
import { fieldClass, smallButton } from "./BookFrame";

const tidyBlanks = (t: string) => t.replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");

/** The paragraph (set apart by blank lines) around a position, as [start, end) in the text. */
function paragraphAt(text: string, pos: number): [number, number] {
  const before = pos > 0 ? text.lastIndexOf("\n\n", pos - 1) : -1;
  const start = before === -1 ? 0 : before + 2;
  let end = text.indexOf("\n\n", pos);
  if (end === -1) end = text.length;
  return [start, Math.max(start, end)];
}

/** Buttons above a chapter's text that set a line as a heading, a quote, a Bible verse or writing lines, so nobody has to type symbols. */
export function FormatBar({ body, onChange, textareaRef }: { body: string; onChange: (body: string) => void; textareaRef: RefObject<HTMLTextAreaElement | null> }) {
  const [help, setHelp] = useState(false);
  const [verseOpen, setVerseOpen] = useState(false);
  const [verseRef, setVerseRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const caret = () => textareaRef.current?.selectionStart ?? body.length;

  function apply(next: string, keep: string) {
    const clean = tidyBlanks(next);
    onChange(clean);
    const at = clean.indexOf(keep);
    const end = at === -1 ? clean.length : at + keep.length;
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(end, end);
    }, 0);
  }

  function heading() {
    setNote("");
    const pos = caret();
    const s = pos > 0 ? body.lastIndexOf("\n", pos - 1) + 1 : 0;
    let e = body.indexOf("\n", pos);
    if (e === -1) e = body.length;
    const line = body.slice(s, e).trim();
    if (!line) return setNote("Tap inside the line you want as a heading, then tap Heading.");
    const plain = line.replace(/^(#{1,3}|>)[ \t]+/, "");
    const next = /^#{1,3}[ \t]/.test(line) ? plain : `## ${plain}`;
    apply(`${body.slice(0, s)}\n\n${next}\n\n${body.slice(e)}`, next);
  }

  function quote() {
    setNote("");
    const [s, e] = paragraphAt(body, caret());
    const para = body.slice(s, e).replace(/\s*\n\s*/g, " ").trim();
    if (!para) return setNote("Tap inside the paragraph you want as a quote, then tap Quote.");
    const plain = para.replace(/^(#{1,3}[ \t]+|>[ \t]+)/, "");
    const next = para.startsWith("> ") ? plain : `> ${plain}`;
    apply(body.slice(0, s) + next + body.slice(e), next);
  }

  function insertAfterParagraph(block: string) {
    const [, e] = paragraphAt(body, caret());
    apply(`${body.slice(0, e)}\n\n${block}\n\n${body.slice(e)}`, block);
  }

  async function addVerse() {
    const ref = verseRef.trim();
    if (!ref || busy) return;
    setBusy(true);
    setNote("");
    try {
      const r = await fillVerses(`{{${ref}}}`);
      if (r.filled < 1) {
        setNote("We could not find that verse. Check the spelling, for example John 3:16.");
      } else {
        insertAfterParagraph(r.text);
        setVerseRef("");
        setVerseOpen(false);
      }
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The verse could not be added just now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5" onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}>
        <button type="button" onClick={heading} className={smallButton} title="Make the line you are in a heading">Heading</button>
        <button type="button" onClick={quote} className={smallButton} title="Set the paragraph you are in apart as a quote">Quote</button>
        <button type="button" onClick={() => { setVerseOpen((v) => !v); setNote(""); }} aria-expanded={verseOpen} className={cn(smallButton, verseOpen && "border-ink/40")} title="Add a Bible verse">Scripture</button>
        <button type="button" onClick={() => { setNote(""); insertAfterParagraph("___"); }} className={smallButton} title="Add lines for the reader to write on">Writing lines</button>
        <span className="flex-1" />
        <button type="button" onClick={() => setHelp((h) => !h)} aria-expanded={help} className={cn(smallButton, "text-muted")}>How it works</button>
      </div>

      {verseOpen && (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-line p-2.5">
          <label className="sr-only" htmlFor="verse-ref">Bible reference</label>
          <input id="verse-ref" value={verseRef} maxLength={50} onChange={(e) => { setVerseRef(e.target.value); setNote(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addVerse(); } }} placeholder="John 3:16 or Psalm 23:1-3" className={cn(fieldClass, "h-9 min-w-0 flex-1 text-ink")} />
          <button type="button" disabled={!verseRef.trim() || busy} onClick={() => void addVerse()} className={cn(smallButton, "border-transparent bg-brand-500 text-white hover:bg-brand-500/90")}>{busy ? "Adding…" : "Add verse"}</button>
          <span className="w-full text-[12px] text-muted">The verse is added from the King James Bible, after the paragraph you are in.</span>
        </div>
      )}

      {note && <p role="status" className="m-0 text-[13px] font-semibold text-ink">{note}</p>}

      {help && (
        <div className="rounded-[12px] border border-line bg-card p-3 text-[13px]">
          <p className="m-0 mb-3 text-muted">Tap inside the line or paragraph you are writing, then tap a button. Tap it again to undo.</p>
          <dl className="m-0 grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-3">
            <dt className="font-semibold text-ink">Heading</dt>
            <dd className="m-0">
              <span className="block text-[12px] text-muted">A title inside a chapter, for a new part</span>
              <span className="mt-1 block border-b border-line pb-1.5 text-[15px] font-bold text-ink">Why grace comes first</span>
            </dd>
            <dt className="font-semibold text-ink">Quote</dt>
            <dd className="m-0">
              <span className="block text-[12px] text-muted">A line worth pulling out</span>
              <span className="mt-1 block border-l-2 border-brand-500 pl-3 italic text-ink">Grace is not earned, it is given.</span>
            </dd>
            <dt className="font-semibold text-ink">Scripture</dt>
            <dd className="m-0">
              <span className="block text-[12px] text-muted">Type the reference and we add the verse</span>
              <span className="mt-1 block border-l-2 border-brand-500 pl-3 italic text-ink">&ldquo;For by grace are ye saved through faith&hellip;&rdquo; &mdash; Ephesians 2:8 (KJV)</span>
            </dd>
            <dt className="font-semibold text-ink">Writing lines</dt>
            <dd className="m-0">
              <span className="block text-[12px] text-muted">Space for the reader to write their own answer</span>
              <span className="mt-1 block h-4 border-b border-line-strong" />
              <span className="block h-4 border-b border-line-strong" />
            </dd>
          </dl>
        </div>
      )}
    </div>
  );
}
