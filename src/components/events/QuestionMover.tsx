"use client";

import { useEffect, useRef, useState } from "react";
import { below, moveQuestion } from "@/lib/question-order";

type Item = { id: string; showIf?: { id: string; is: string } | null };

/** Dragging by the handle, with a mouse or a finger. Cards are marked with data-question="<id>". */
export function useQuestionDrag<T extends Item>(list: T[], setList: (next: T[]) => void) {
  const [drag, setDrag] = useState<{ id: string; over: string | null } | null>(null);
  const latest = useRef(list);
  const stop = useRef<() => void>(() => {});
  useEffect(() => {
    latest.current = list;
  }, [list]);
  useEffect(() => () => stop.current(), []);

  function start(id: string, event: React.PointerEvent) {
    if (event.button !== 0) return;
    event.preventDefault();
    stop.current();
    let x = event.clientX;
    let y = event.clientY;
    let over: string | null = null;
    let frame = 0;

    const look = () => {
      const card = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-question]");
      const target = card?.dataset.question ?? null;
      const from = latest.current.findIndex((q) => q.id === id);
      const to = latest.current.findIndex((q) => q.id === target);
      over = to >= 0 && moveQuestion(latest.current, from, to) ? target : null;
      setDrag({ id, over });
    };
    // Near the top or bottom of the screen the page scrolls by itself.
    const scroll = () => {
      const step = y < 110 ? -10 : y > window.innerHeight - 120 ? 10 : 0;
      if (step) {
        window.scrollBy(0, step);
        look();
      }
      frame = window.requestAnimationFrame(scroll);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      look();
    };
    const end = (e: PointerEvent) => {
      stop.current();
      if (e.type !== "pointerup" || !over) return;
      const from = latest.current.findIndex((q) => q.id === id);
      const to = latest.current.findIndex((q) => q.id === over);
      const next = moveQuestion(latest.current, from, to);
      if (next) setList(next);
    };
    stop.current = () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    frame = window.requestAnimationFrame(scroll);
    setDrag({ id, over: null });
  }

  /** How a card looks while something is being dragged. */
  const look = (id: string) => (drag?.id === id ? " opacity-50" : drag?.over === id ? " outline-2 outline-dashed outline-offset-2 outline-brand-500" : "");

  return { start, look };
}

const square = "flex h-9 w-9 items-center justify-center rounded-[10px] border border-line-strong disabled:opacity-30";

/** The top line of a question card: the drag handle, its number, and the two arrows. */
export function QuestionMover<T extends Item>({ list, index, setList, onDrag }: { list: T[]; index: number; setList: (next: T[]) => void; onDrag: (e: React.PointerEvent) => void }) {
  const up = index > 0 ? moveQuestion(list, index, index - 1) : null;
  const next = below(list, index);
  const down = next >= 0 ? moveQuestion(list, index, next) : null;

  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Drag question ${index + 1}`} title="Drag to move" onPointerDown={onDrag} className="flex h-9 w-9 cursor-grab touch-none select-none items-center justify-center rounded-[10px] text-muted active:cursor-grabbing">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M9 4.5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Zm6 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4ZM9 10.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Zm6 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4ZM9 16.1a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Zm6 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z" />
        </svg>
      </button>
      <span className="flex-1 text-[13px] font-semibold text-muted">Question {index + 1}</span>
      {([["Move up", up, "m6 15 6-6 6 6"], ["Move down", down, "m6 9 6 6 6-6"]] as const).map(([name, result, path]) => (
        <button key={name} type="button" aria-label={`${name}: question ${index + 1}`} title={name} disabled={!result} onClick={() => result && setList(result)} className={square}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={path} />
          </svg>
        </button>
      ))}
    </div>
  );
}
