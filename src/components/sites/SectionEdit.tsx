"use client";

import { createContext, createElement, useContext, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Editing on the builder's live preview: every section gets an outline and a small toolbar on
 * hover, to drag it somewhere else, move it up or down, hide it, or open its settings. The builder
 * provides SectionEdit around the preview; on the real website there's no provider, so sections
 * render as they are and none of this exists.
 */

export type SectionEditApi = {
  /** The section whose settings are open in the builder. */
  selected: string | null;
  select: (key: string) => void;
  /** Put `key` just before or after `target`. */
  move: (key: string, target: string, place: "before" | "after") => void;
  /** One place up or down among the sections shown. */
  step: (key: string, dir: -1 | 1) => void;
  hide: (key: string) => void;
  label: (key: string) => string;
  /** Templates: the name of the section's next design (null: it has only one). */
  nextDesign?: (key: string) => string | null;
  /** Switch the section to its next design. */
  swap?: (key: string) => void;
  /** Change a piece of text right on the page ("headline", "offerings.0.title", ...). */
  setText?: (path: string, value: string) => void;
  /** Open the photo picker for a spot on the page ("hero", "about", "offer2", ...). */
  pickPhoto?: (slot: string) => void;
  /** Set which profile items a section shows, in order (products, portfolio, packages, reviews, services). */
  setPicks?: (key: string, ids: (string | number)[]) => void;
};

export const SectionEdit = createContext<SectionEditApi | null>(null);

// The section being dragged (only one drag at a time).
let dragging: string | null = null;

const BTN = "flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 hover:bg-white/15 disabled:opacity-30";

export function Editable({ k, children, fixed = false }: { k: string; children: React.ReactNode; fixed?: boolean }) {
  const api = useContext(SectionEdit);
  const [armed, setArmed] = useState(false);
  const [over, setOver] = useState<"before" | "after" | null>(null);
  const [dragged, setDragged] = useState(false);
  if (!api) return <>{children}</>;
  const selected = api.selected === k;

  return (
    <div
      data-edit-key={k}
      className={cn("group/edit relative", dragged && "opacity-40")}
      draggable={!fixed && armed}
      onDragStart={(e) => {
        dragging = k;
        // Changing the page during dragstart can cancel the drag in Chrome, so fade it a moment later.
        window.setTimeout(() => setDragged(true), 0);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", k);
      }}
      onDragEnd={() => {
        dragging = null;
        setDragged(false);
        setArmed(false);
      }}
      onDragOver={(e) => {
        if (fixed || !dragging || dragging === k) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        const box = e.currentTarget.getBoundingClientRect();
        setOver(e.clientY < box.top + box.height / 2 ? "before" : "after");
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        const from = dragging ?? e.dataTransfer.getData("text/plain");
        if (from && from !== k && over) api.move(from, k, over);
        setOver(null);
      }}
    >
      {children}

      {/* Outline */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-[35] transition-shadow",
          selected ? "shadow-[inset_0_0_0_2px_#2563EB]" : "group-hover/edit:shadow-[inset_0_0_0_2px_rgb(37_99_235/0.55)]",
        )}
      />
      {/* Where it will land */}
      {over ? <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 z-[36] h-1 rounded-full bg-[#2563EB]", over === "before" ? "top-0 -translate-y-1/2" : "bottom-0 translate-y-1/2")} /> : null}

      {/* Toolbar: stays in view (below a store's pinned header) while the section is on screen. */}
      <div className="pointer-events-none absolute inset-0 z-40">
      <div
        className={cn(
          "pointer-events-auto sticky left-3 top-20 ml-3 mt-3 flex w-fit items-center gap-0.5 rounded-lg bg-[#111827] p-1 font-sans text-[12px] font-semibold text-white shadow-lg transition-opacity",
          selected ? "opacity-100" : "opacity-0 group-hover/edit:opacity-100 focus-within:opacity-100",
        )}
      >
        {!fixed ? (
          <span
            title="Drag to move"
            onMouseDown={() => setArmed(true)}
            onMouseUp={() => setArmed(false)}
            className="flex h-7 w-6 cursor-grab items-center justify-center rounded-md text-white/70 hover:bg-white/15 active:cursor-grabbing"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              {[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} />))}
            </svg>
          </span>
        ) : null}
        <button type="button" onClick={() => api.select(k)} className={cn(BTN, "max-w-[160px] truncate px-2")}>
          {api.label(k)}
        </button>
        {!fixed ? (
          <>
            <button type="button" onClick={() => api.step(k, -1)} aria-label="Move up" title="Move up" className={BTN}>
              ↑
            </button>
            <button type="button" onClick={() => api.step(k, 1)} aria-label="Move down" title="Move down" className={BTN}>
              ↓
            </button>
            <button type="button" onClick={() => api.hide(k)} aria-label="Hide" title="Hide this section" className={BTN}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
                <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a17 17 0 0 1-3 3.6M6.4 7.4C4.4 8.7 3 10.6 2.5 12c1 1.5 4.5 6 9.5 6 1.6 0 3-.4 4.3-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            </button>
          </>
        ) : null}
        {api.nextDesign?.(k) ? (
          <button type="button" onClick={() => api.swap?.(k)} title={`Try the ${api.nextDesign(k)} design`} className={cn(BTN, "gap-1 px-2")}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" />
            </svg>
            Design
          </button>
        ) : null}
        <button type="button" onClick={() => api.select(k)} className={cn(BTN, "bg-[#2563EB] px-2.5 hover:bg-[#1D4ED8]")}>
          Edit
        </button>
      </div>
      </div>
    </div>
  );
}

/**
 * Text the owner can change by clicking it on the builder's preview. On the real website it's
 * plain text. Plain text only (pasting drops formatting); Enter finishes a one-line text, Escape
 * puts it back. The change is saved when they click away.
 */
export function EditText({
  path,
  value,
  as = "span",
  className,
  multiline = false,
  max,
  placeholder = "Type here",
}: {
  path: string;
  value: string | null | undefined;
  as?: "span" | "p" | "h1" | "h2" | "h3" | "blockquote" | "dt" | "dd" | "summary";
  className?: string;
  multiline?: boolean;
  max: number;
  placeholder?: string;
}) {
  const api = useContext(SectionEdit);
  if (!api?.setText) return createElement(as, { className }, value);
  const setText = api.setText;
  return createElement(
    as,
    {
      // A new value (after saving or undo) starts a fresh element, so React and the typing never clash.
      key: value ?? "",
      className: cn(
        className,
        "cursor-text rounded-[3px] outline-none transition-shadow hover:shadow-[0_0_0_2px_rgb(37_99_235/0.45)] focus:shadow-[0_0_0_2px_#2563EB]",
        "empty:before:pointer-events-none empty:before:opacity-40 empty:before:content-[attr(data-placeholder)]",
        multiline && "whitespace-pre-line",
      ),
      contentEditable: "plaintext-only",
      suppressContentEditableWarning: true,
      spellCheck: true,
      role: "textbox",
      "aria-label": "Edit text",
      "data-placeholder": placeholder,
      // For the AI buttons (TextAiBar): what this text is, how long it may be.
      "data-edit-path": path,
      "data-max": max,
      "data-multiline": multiline ? "1" : undefined,
      // Text inside links and buttons: edit it instead of following them.
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === "Escape") {
          e.currentTarget.innerText = value ?? "";
          e.currentTarget.blur();
        }
      },
      onPaste: (e: React.ClipboardEvent<HTMLElement>) => {
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        document.execCommand("insertText", false, multiline ? text : text.replace(/\s*\n\s*/g, " "));
      },
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        const next = e.currentTarget.innerText.replace(/\u00a0/g, " ").trim().slice(0, max);
        if (next !== (value ?? "").trim()) setText(path, next);
      },
    },
    value,
  );
}

/**
 * A "Change photo" button over a photo on the builder's preview (nothing on the real website).
 * Put it inside a positioned box that holds the photo.
 */
export function EditPhoto({ slot, className }: { slot: string; className?: string }) {
  const api = useContext(SectionEdit);
  if (!api?.pickPhoto) return null;
  const pick = api.pickPhoto;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        pick(slot);
      }}
      className={cn(
        "absolute z-[38] flex items-center gap-1.5 rounded-lg bg-[#111827]/90 px-2.5 py-1.5 font-sans text-[12px] font-semibold text-white shadow-lg backdrop-blur transition hover:bg-[#2563EB]",
        className ?? "bottom-3 right-3",
      )}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 7h3l2-2h6l2 2h3v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
      </svg>
      Change photo
    </button>
  );
}

/**
 * Small buttons on an item from the profile (a product, project, review…) in the builder's preview:
 * move it earlier or later, or take it off the website. `shown` is the list as it appears now
 * (automatic or chosen); any change makes it the owner's own list.
 */
export function ItemTools({ section, id, shown, className }: { section: string; id: string | number; shown: (string | number)[]; className?: string }) {
  const api = useContext(SectionEdit);
  if (!api?.setPicks) return null;
  const set = api.setPicks;
  const at = shown.indexOf(id);
  const move = (by: number) => {
    const next = [...shown];
    const to = at + by;
    if (to < 0 || to >= next.length) return;
    [next[at], next[to]] = [next[to], next[at]];
    set(section, next);
  };
  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const btn = "flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15 disabled:opacity-30";
  return (
    <span className={cn("absolute right-2 top-2 z-[38] flex items-center gap-0.5 rounded-lg bg-[#111827]/90 p-0.5 font-sans text-[13px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-within:opacity-100", className)}>
      <button type="button" aria-label="Move earlier" title="Move earlier" disabled={at <= 0} onClick={(e) => (stop(e), move(-1))} className={btn}>
        ←
      </button>
      <button type="button" aria-label="Move later" title="Move later" disabled={at === shown.length - 1} onClick={(e) => (stop(e), move(1))} className={btn}>
        →
      </button>
      <button type="button" aria-label="Take off the website" title="Take off the website" onClick={(e) => (stop(e), set(section, shown.filter((x) => x !== id)))} className={btn}>
        ✕
      </button>
    </span>
  );
}
