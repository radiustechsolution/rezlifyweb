"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AUDIO_ACCEPT, fetchAudios, formatLength, uploadAudio, waitForAudio, type SiteAudio } from "@/lib/site-audio";
import { smallButton } from "./BookFrame";
import { compressForSpeech, needsCompressing } from "@/lib/compress-audio";

/** The longest recording that can become a book, in seconds (the server enforces the same limit). */
export const MAX_RECORDING_SECONDS = 14400;

/** Choose a recording from the audio library, or upload a new one. */
export function RecordingPicker({ value, onPick }: { value: number | null; onPick: (audio: SiteAudio) => void }) {
  const [list, setList] = useState<SiteAudio[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [squeeze, setSqueeze] = useState<number | null>(null);
  const stopper = useRef<AbortController | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    fetchAudios().then((l) => live && setList(l.list)).catch(() => live && setList([]));
    return () => { live = false; };
  }, []);

  async function send(f: File) {
    setMessage("");
    setProgress(0);
    try {
      let toSend = f;
      if (needsCompressing(f)) {
        setMessage("This recording is large, so it is being made smaller first. Keep this page open.");
        stopper.current = new AbortController();
        setSqueeze(0);
        toSend = await compressForSpeech(f, { onProgress: setSqueeze, signal: stopper.current.signal });
        setSqueeze(null);
        setMessage("");
      }
      let made = await uploadAudio(toSend, { onProgress: setProgress });
      setList((l) => [made, ...(l ?? [])]);
      if (made.status === "processing") {
        setMessage("Getting it ready…");
        made = await waitForAudio(made);
        setList((l) => (l ?? []).map((a) => (a.id === made.id ? made : a)));
      }
      setMessage("");
      if (made.status === "ready") onPick(made);
      else setMessage(made.error ?? "That recording could not be prepared.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "The upload did not finish. Please try again.");
    } finally {
      setProgress(null);
      setSqueeze(null);
      stopper.current = null;
    }
  }

  const ready = (list ?? []).filter((a) => a.status === "ready");

  return (
    <div className="space-y-2">
      {list === null && <p className="m-0 text-[13px] text-muted">Loading your recordings…</p>}
      {list && ready.length === 0 && <p className="m-0 text-[13px] text-muted">You have no recordings yet. Upload one to start.</p>}
      {ready.length > 0 && (
        <ul role="radiogroup" aria-label="Recordings" className="m-0 max-h-56 list-none space-y-1.5 overflow-y-auto p-0">
          {ready.map((a) => {
            const tooLong = a.seconds !== null && a.seconds > MAX_RECORDING_SECONDS;
            const on = value === a.id;
            return (
              <li key={a.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={tooLong}
                  onClick={() => onPick(a)}
                  className={cn("flex w-full items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-left text-[14px] disabled:opacity-50", on ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}
                >
                  <span className="min-w-0 truncate font-semibold">{a.title}</span>
                  <span className="shrink-0 text-[12px] text-muted">{tooLong ? "Over 4 hours" : formatLength(a.seconds)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input ref={file} type="file" accept={AUDIO_ACCEPT} className="sr-only" aria-label="Upload a recording" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f); }} />
        <button type="button" disabled={progress !== null} onClick={() => file.current?.click()} className={smallButton}>{squeeze !== null ? `Making it smaller ${Math.round(squeeze * 100)}%` : progress !== null ? `Uploading ${Math.round(progress * 100)}%` : "Upload a new recording"}</button>
        {squeeze !== null && <button type="button" onClick={() => stopper.current?.abort()} className={smallButton}>Cancel</button>}
        {message && <span role="status" className="text-[13px] text-muted">{message}</span>}
      </div>
    </div>
  );
}
