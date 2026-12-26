"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { sizeWords, uploadSiteFile } from "@/lib/site-files";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

/** A row's file: a PDF uploaded from the owner's device, or a link they paste. */
export function FileField({ label, value, busy, onPick }: { label: string; value: string; busy: boolean; onPick: (url: string, info?: { name: string; size: string }) => void }) {
  const [sending, setSending] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [paste, setPaste] = useState(value);
  const [message, setMessage] = useState("");
  const locked = busy || sending;

  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setMessage("");
    setSending(true);
    try {
      const saved = await uploadSiteFile(file);
      setPasting(false);
      setPaste(saved.url);
      onPick(saved.url, { name: file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim(), size: sizeWords(saved.size) });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "The file could not be saved.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-[12px] text-muted">{label}</span>
      {value && (
        <p className="m-0 text-[13px]">
          <a href={value} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Open the file
          </a>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className={cn(small, "relative cursor-pointer overflow-hidden", locked && "pointer-events-none opacity-50")}>
          {sending ? "Saving…" : value ? "Upload another PDF" : "Upload PDF"}
          <input type="file" accept="application/pdf,.pdf" className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" disabled={locked} onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
        </label>
        <button type="button" className={small} disabled={locked} onClick={() => setPasting((v) => !v)}>
          Paste a link
        </button>
        {value && (
          <button type="button" className={small} disabled={locked} onClick={() => { setPaste(""); onPick(""); }}>
            Remove file
          </button>
        )}
      </div>
      {pasting && (
        <input className={field} value={paste} disabled={locked} placeholder="https://…" aria-label={`${label}: link`} onChange={(e) => setPaste(e.target.value)} onBlur={() => paste.trim() !== value && onPick(paste.trim())} />
      )}
      {message && <p role="alert" className="m-0 text-[13px] text-red-600">{message}</p>}
    </div>
  );
}
