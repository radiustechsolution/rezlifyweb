"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const WIDTH = 1280;
const HEIGHT = 800;

/**
 * A small, real picture of a design: its own home page, shrunk to fit. It is the live preview, so it is always
 * up to date, and nothing in it can be clicked. It loads only once it scrolls into view.
 */
export function DesignThumb({ designKey, mode, name, className }: { designKey: string; mode: "light" | "dark"; name: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / WIDTH);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={box} className={cn("relative w-full overflow-hidden rounded-[12px] border border-line bg-sand", className)} style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} aria-hidden="true">
      {scale > 0 && (
        <iframe
          title={`${name} home page`}
          src={`/template-preview/${designKey}/${mode}`}
          loading="lazy"
          tabIndex={-1}
          className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
          style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})`, transformOrigin: "top left" }}
        />
      )}
    </div>
  );
}
