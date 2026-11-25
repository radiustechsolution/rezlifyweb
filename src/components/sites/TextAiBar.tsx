"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { rewriteSiteText, SiteError, type RewriteHow } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * AI buttons over the text being edited in the builder's preview: Rewrite, Shorter, Friendlier,
 * Professional, Pidgin. The owner sees the new version first, then keeps it or not. Keeping it
 * puts it in the text and saves it the same way typing does.
 *
 * Put it inside the preview's scrolling box (which must be position: relative).
 */

const HOWS: { key: RewriteHow; label: string }[] = [
  { key: "rewrite", label: "Rewrite" },
  { key: "shorter", label: "Shorter" },
  { key: "friendlier", label: "Friendlier" },
  { key: "professional", label: "Professional" },
  { key: "pidgin", label: "Pidgin" },
];

type Pos = { top: number; left: number; below: boolean };

function message(e: unknown): string {
  if (e instanceof SiteError) {
    if (e.status === 429) return "You've used AI help a lot for now. Please try again later.";
    if (e.status === 0) return "No internet connection. Please try again.";
    return e.message;
  }
  return "Something went wrong. Please try again.";
}

export function TextAiBar({ box }: { box: React.RefObject<HTMLDivElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [busy, setBusy] = useState<RewriteHow | null>(null);
  const [suggestion, setSuggestion] = useState<{ how: RewriteHow; text: string } | null>(null);
  const [error, setError] = useState("");

  const place = useCallback(() => {
    const b = box.current;
    if (!b || !target || !target.isConnected) return setPos(null);
    const r = target.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const top = r.top - br.top + b.scrollTop;
    // Near the top of the preview there's no room above, so it sits under the text.
    const below = r.top - br.top < 56;
    const left = Math.max(8, Math.min(r.left - br.left + b.scrollLeft, b.clientWidth - 392));
    setPos({ top: below ? top + r.height + 8 : top - 46, left, below });
  }, [box, target]);

  // Follow focus inside the preview: any editable text gets the bar.
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const onIn = (e: FocusEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-edit-path]");
      if (!el) return;
      setTarget((was) => {
        if (was !== el) {
          setSuggestion(null);
          setError("");
        }
        return el;
      });
    };
    const onOut = () => {
      window.setTimeout(() => {
        const a = document.activeElement;
        if (bar.current?.contains(a)) return;
        if (a instanceof HTMLElement && a.closest("[data-edit-path]") && b.contains(a)) return;
        setTarget(null);
        setSuggestion(null);
        setError("");
      }, 120);
    };
    b.addEventListener("focusin", onIn);
    b.addEventListener("focusout", onOut);
    return () => {
      b.removeEventListener("focusin", onIn);
      b.removeEventListener("focusout", onOut);
    };
  }, [box]);

  useEffect(() => {
    place();
    const b = box.current;
    if (!b || !target) return;
    const ro = new ResizeObserver(place);
    ro.observe(target);
    b.addEventListener("scroll", place, { passive: true });
    target.addEventListener("input", place);
    return () => {
      ro.disconnect();
      b.removeEventListener("scroll", place);
      target.removeEventListener("input", place);
    };
  }, [box, target, place]);

  if (!target || !pos) return null;

  const current = target.innerText.replace(/ /g, " ").trim();
  const max = Number(target.dataset.max) || 300;
  const tooShort = current.length < 3;

  async function ask(how: RewriteHow) {
    if (!target || tooShort) return;
    setBusy(how);
    setError("");
    try {
      const res = await rewriteSiteText({ text: current, how, max, where: target.dataset.editPath });
      setSuggestion({ how, text: res.data.text });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  }

  function use() {
    if (!target || !suggestion) return;
    // In the text, then out of it: it saves the same way as typing.
    target.innerText = suggestion.text;
    setSuggestion(null);
    target.blur();
  }

  // Buttons keep the text focused (so the bar stays and the text isn't saved half-way).
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div
      ref={bar}
      style={{ top: pos.top, left: pos.left }}
      className="absolute z-[60] w-[min(384px,calc(100%-16px))] font-sans text-[#111]"
      onMouseDown={keep}
    >
      <div className="flex items-center gap-0.5 overflow-x-auto rounded-xl border border-black/10 bg-white p-1 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.35)] [scrollbar-width:none]">
        <span className="flex shrink-0 items-center gap-1 px-1.5 text-[11px] font-bold text-[#555]">
          <Sparkle /> AI
        </span>
        {HOWS.map((h) => (
          <button
            key={h.key}
            type="button"
            tabIndex={-1}
            disabled={busy !== null || tooShort}
            title={tooShort ? "Type a few words first" : undefined}
            onMouseDown={keep}
            onClick={() => ask(h.key)}
            className={cn("h-8 shrink-0 rounded-lg px-2.5 text-[12px] font-semibold hover:bg-black/5 disabled:opacity-40", suggestion?.how === h.key && "bg-black/5")}
          >
            {busy === h.key ? "…" : h.label}
          </button>
        ))}
      </div>

      {error ? <p className="mt-1.5 rounded-lg bg-white px-3 py-2 text-[12px] text-red-600 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.35)]">{error}</p> : null}

      {suggestion ? (
        <div className="mt-1.5 rounded-xl border border-black/10 bg-white p-3 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.35)]">
          <p className={cn("max-h-48 overflow-y-auto text-[14px] leading-relaxed", busy && "opacity-40")}>{suggestion.text}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" tabIndex={-1} onMouseDown={keep} onClick={use} disabled={busy !== null} className="h-8 rounded-lg bg-[#111] px-3 text-[12px] font-semibold text-white hover:bg-black/85 disabled:opacity-50">
              Use this
            </button>
            <button type="button" tabIndex={-1} onMouseDown={keep} onClick={() => ask(suggestion.how)} disabled={busy !== null} className="h-8 rounded-lg border border-black/15 px-3 text-[12px] font-semibold hover:bg-black/5 disabled:opacity-50">
              {busy ? "Writing…" : "Try again"}
            </button>
            <button type="button" tabIndex={-1} onMouseDown={keep} onClick={() => setSuggestion(null)} className="h-8 px-2 text-[12px] font-semibold text-[#666] hover:text-[#111]">
              Keep mine
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9L12 2zm7 12l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z" />
    </svg>
  );
}
