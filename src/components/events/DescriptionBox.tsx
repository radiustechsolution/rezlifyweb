"use client";

import { useRef, useState } from "react";
import { EXAMPLE, tidy } from "@/lib/rich-text";
import { RichText } from "./RichText";

const tool = "h-9 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold";

/** The description field, with buttons for bold, headings and lists and a look at the result. */
export function DescriptionBox({ value, onChange, className, maxLength = 5000 }: { value: string; onChange: (v: string) => void; className: string; maxLength?: number }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  // What was there before "Format for me", for as long as nothing else has been typed.
  const [before, setBefore] = useState<{ was: string; became: string } | null>(null);
  const canUndo = before !== null && before.became === value;
  const tidied = value.trim() ? tidy(value) : value;
  const canTidy = tidied !== value.trim() && tidied.length <= maxLength;

  function format() {
    setBefore({ was: value, became: tidied });
    onChange(tidied);
    setPreview(true);
  }

  function put(next: string, from: number, to: number) {
    if (next.length > maxLength) return;
    onChange(next);
    window.requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(from, to);
    });
  }

  function bold() {
    const el = box.current;
    if (!el) return;
    const picked = value.slice(el.selectionStart, el.selectionEnd);
    // Keep spaces outside the stars, or the words would not turn bold. One line at a time.
    const words = picked.split("\n")[0].trim() || "bold words";
    const start = el.selectionStart + (picked.length - picked.trimStart().length);
    const end = picked.split("\n")[0].trim() ? start + words.length : el.selectionEnd;
    put(`${value.slice(0, start)}**${words}**${value.slice(end)}`, start + 2, start + 2 + words.length);
  }

  /** Puts a mark at the start of every selected line, or takes it off again. */
  function mark(kind: "heading" | "bullet" | "number") {
    const el = box.current;
    if (!el) return;
    const start = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const found = value.indexOf("\n", Math.max(el.selectionEnd - (el.selectionEnd > el.selectionStart ? 1 : 0), start));
    const end = found < 0 ? value.length : found;
    const lines = value.slice(start, end).split("\n");
    const has = { heading: /^\s*#{1,3}\s+/, bullet: /^\s*[-•*]\s+/, number: /^\s*\d{1,3}[.)]\s+/ }[kind];
    const off = lines.every((l) => !l.trim() || has.test(l)) && lines.some((l) => l.trim());
    let n = 0;
    const next = lines
      .map((l) => {
        if (!l.trim() && lines.length > 1) return l;
        const bare = l.replace(/^\s*(#{1,3}|[-•*]|\d{1,3}[.)])\s+/, "");
        if (off) return bare;
        n += 1;
        return (kind === "heading" ? "## " : kind === "bullet" ? "- " : `${n}. `) + bare;
      })
      .join("\n");
    put(value.slice(0, start) + next + value.slice(end), start + next.length, start + next.length);
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["Bold", bold],
            ["Heading", () => mark("heading")],
            ["• List", () => mark("bullet")],
            ["1. List", () => mark("number")],
          ] as const
        ).map(([name, run]) => (
          <button key={name} type="button" className={`${tool} disabled:opacity-40`} disabled={preview} onClick={run}>{name}</button>
        ))}
        <button type="button" className={`${tool} ml-auto`} aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
      </div>
      {!value.trim() && !preview && (
        <button type="button" className={`${tool} justify-self-start`} onClick={() => onChange(EXAMPLE)}>Use an example</button>
      )}
      {(canTidy || canUndo) && (
        <div className="flex flex-wrap gap-1.5">
          {canTidy && <button type="button" className="h-10 rounded-[10px] bg-brand-500 px-4 text-[13px] font-bold text-white" onClick={format}>Format for me</button>}
          {canUndo && (
            <button type="button" className={tool} onClick={() => { onChange(before.was); setBefore(null); setPreview(false); }}>Undo formatting</button>
          )}
        </div>
      )}
      {preview ? (
        <div className="min-h-[9rem] rounded-[12px] border border-line p-3 text-[15px] font-normal leading-relaxed">
          {value.trim() ? <RichText text={value} /> : <p className="m-0 text-muted">Nothing to show yet.</p>}
        </div>
      ) : (
        <textarea ref={box} aria-label="Description" className={`${className} font-normal`} rows={9} value={value} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
      )}
      <p className="m-0 text-[12px] font-normal text-muted">Type or paste your text, then tap Format for me. To make words bold, select them and tap Bold.</p>
    </div>
  );
}
