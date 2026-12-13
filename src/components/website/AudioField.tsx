"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AUDIO_ACCEPT, fetchAudios, formatLength, uploadAudio, waitForAudio, type SiteAudio } from "@/lib/site-audio";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

/** A row's audio: one from the owner's library, a fresh upload, or a link they paste. */
export function AudioField({ label, value, busy, onPick }: { label: string; value: string; busy: boolean; onPick: (value: string) => void }) {
  const [list, setList] = useState<SiteAudio[] | null>(null);
  const [pasting, setPasting] = useState(false);
  const [paste, setPaste] = useState(value);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    fetchAudios().then((l) => live && setList(l.list)).catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, []);

  const match = list?.find((a) => a.url && a.url === value);
  const custom = pasting || (!!value && !match);
  const chosen = match ? (match.url as string) : custom ? "__link" : "";
  const working = progress !== null;

  async function send(f: File) {
    setMessage("");
    setProgress(0);
    try {
      let made = await uploadAudio(f, { onProgress: setProgress });
      setList((l) => [made, ...(l ?? [])]);
      if (made.status === "processing") {
        setMessage("Getting it ready so it plays everywhere…");
        made = await waitForAudio(made);
        setList((l) => (l ?? []).map((a) => (a.id === made.id ? made : a)));
      }
      if (made.status === "ready" && made.url) {
        setPasting(false);
        setMessage("");
        onPick(made.url);
      } else {
        setMessage(made.error || "That recording could not be used. Try another file.");
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "That did not upload.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="block">
        <span className="text-[12px] text-muted">{label}</span>
        <select className={cn(field, "mt-0.5")} value={chosen} disabled={busy || working || list === null} onChange={(e) => {
          const v = e.target.value;
          if (v === "__link") return setPasting(true);
          setPasting(false);
          if (v !== value) onPick(v);
        }}>
          <option value="">No audio</option>
          {(list ?? []).filter((a) => a.status === "ready" && a.url).map((a) => (
            <option key={a.id} value={a.url as string}>{a.title}{a.seconds ? ` (${formatLength(a.seconds)})` : ""}</option>
          ))}
          <option value="__link">A link I paste</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={small} disabled={busy || working} onClick={() => file.current?.click()}>{working ? `Uploading ${Math.round((progress ?? 0) * 100)}%` : "Upload audio"}</button>
        <a href="/account/website/audio" className="text-[12px] font-semibold text-ink underline">Audio library</a>
        <input ref={file} type="file" accept={AUDIO_ACCEPT} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f); }} />
      </div>
      {message && <p className="m-0 text-[12px] text-muted" role="status">{message}</p>}
      {custom && (
        <label className="block">
          <span className="text-[12px] text-muted">Paste the link</span>
          <input className={cn(field, "mt-0.5")} value={paste} disabled={busy} onChange={(e) => setPaste(e.target.value)} onBlur={() => paste !== value && onPick(paste)} />
        </label>
      )}
    </div>
  );
}
