"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A panel width the person chose, remembered in this browser. */
export function useWidth(key: string, usual: number) {
  const [width, setWidth] = useState(usual);
  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(key));
      if (saved > 0) setWidth(saved);
    } catch {
      // Nothing saved, or the browser keeps nothing.
    }
  }, [key]);
  const keep = useCallback(
    (next: number) => {
      setWidth(next);
      try {
        window.localStorage.setItem(key, String(next));
      } catch {
        // It still applies until the page is closed.
      }
    },
    [key],
  );
  return [width, keep] as const;
}

type Props = {
  label: string;
  /** "before": the panel is left of this edge. "after": right of it. */
  panel: "before" | "after";
  min: number;
  max: () => number;
  usual: number;
  onWidth: (width: number) => void;
};

/** The edge between two panels: drag it, or use the arrow keys. Twice tapped, it goes back. */
export function Resize({ label, panel, min, max, usual, onWidth }: Props) {
  const edge = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; width: number } | null>(null);
  const [now, setNow] = useState(usual);

  const measure = () => {
    const el = edge.current;
    const side = panel === "before" ? el?.previousElementSibling : el?.nextElementSibling;
    return side ? Math.round(side.getBoundingClientRect().width) : usual;
  };
  const set = (width: number) => {
    const next = Math.round(Math.max(min, Math.min(max(), width)));
    setNow(next);
    onWidth(next);
  };
  const stop = () => {
    from.current = null;
    edge.current?.closest(".ws")?.classList.remove("sizing");
  };

  return (
    <div
      ref={edge}
      className="sizer"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuenow={now}
      tabIndex={0}
      title="Drag to resize"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, width: measure() };
        e.currentTarget.closest(".ws")?.classList.add("sizing");
      }}
      onPointerMove={(e) => {
        if (!from.current) return;
        const moved = e.clientX - from.current.x;
        set(from.current.width + (panel === "before" ? moved : -moved));
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onDoubleClick={() => set(usual)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const step = (e.key === "ArrowRight" ? 1 : -1) * (panel === "before" ? 1 : -1) * 20;
        set(measure() + step);
      }}
    />
  );
}
