"use client";

import { useEffect, useRef, useState } from "react";
import { usePicker, type Pictures } from "./pictures";
import { setPlanFirst, usePlanFirst } from "./plan";

type Open = "add" | "mode" | "mic" | null;

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** The buttons under the message box. Signed out, each one offers sign-in. */
export function Tools({ guest, text, pictures, onText, onSignIn }: { guest: boolean; text: string; pictures: Pictures; onText: (v: string) => void; onSignIn: () => void }) {
  const [open, setOpen] = useState<Open>(null);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const picker = usePicker(pictures, () => setOpen(null));
  const plan = usePlanFirst();
  // Voice typing is the browser's own; not every browser has it.
  const canSpeak = guest || Boolean(recognitionClass());

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", away);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", away);
    };
  }, [open]);

  useEffect(() => () => recognition.current?.stop(), []);

  const toggle = (next: Open) => setOpen((now) => (now === next ? null : next));

  const speak = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Speech = recognitionClass();
    if (!Speech) return;
    const heard = new Speech();
    const before = text.trim();
    heard.lang = "en-NG";
    heard.interimResults = true;
    heard.continuous = false;
    heard.onresult = (e) => {
      const said = Array.from(e.results, (r) => r[0].transcript).join("");
      onText(`${before} ${said}`.trim().slice(0, 2000));
    };
    heard.onend = heard.onerror = () => setListening(false);
    recognition.current = heard;
    setListening(true);
    heard.start();
  };

  const signInCard = (
    <div className="pop card" role="dialog" aria-label="Sign in for more">
      <h3>Sign in to do more</h3>
      <p>Keep, change and publish your websites.</p>
      <button type="button" className="plain dark" onClick={onSignIn}>
        Sign in
      </button>
    </div>
  );

  return (
    <div className="tools" ref={wrap}>
      {picker.inputs}
      <div className="spot">
        <button type="button" className="round" aria-label="Add" aria-expanded={open === "add"} onClick={() => toggle("add")}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        {open === "add" &&
          (guest ? (
            signInCard
          ) : (
            <div className="pop">{picker.choices}</div>
          ))}
      </div>

      <span className="gap" />

      <div className="spot end">
        <button type="button" className="quiet" aria-expanded={open === "mode"} onClick={() => toggle("mode")}>
          {plan && !guest ? "Plan" : "Build"} <i aria-hidden="true">&#8964;</i>
        </button>
        {open === "mode" &&
          (guest ? (
            signInCard
          ) : (
            <div className="pop">
              {(
                [
                  [false, "Build", "Makes your website right away"],
                  [true, "Plan first", "Shows you the plan, builds when you say so"],
                ] as const
              ).map(([value, name, about]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={plan === value}
                  onClick={() => {
                    setPlanFirst(value);
                    setOpen(null);
                  }}
                >
                  <b>
                    {name} {plan === value && <>&#10003;</>}
                  </b>
                  <span>{about}</span>
                </button>
              ))}
            </div>
          ))}
      </div>

      {canSpeak && (
        <div className="spot end">
          <button type="button" className={listening ? "quiet mic on" : "quiet mic"} aria-label={listening ? "Stop listening" : "Speak"} aria-pressed={listening} onClick={() => (guest ? toggle("mic") : speak())}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />
            </svg>
          </button>
          {open === "mic" && signInCard}
        </div>
      )}
    </div>
  );
}
