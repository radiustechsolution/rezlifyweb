"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { HostingIcon } from "./icons";
import styles from "./DropBox.module.css";

/** "page": a file is being dragged somewhere on the page. "over": it is above the box. */
export type FileDrag = "none" | "page" | "over";

/** Watches for files dragged from the computer, and hands over the one let go on the box. */
export function useFileDrag(onStart: () => void, onFile: (file: File) => void, disabled: boolean) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<FileDrag>("none");
  const handlers = useRef({ onStart, onFile, disabled });

  useEffect(() => {
    handlers.current = { onStart, onFile, disabled };
  });

  useEffect(() => {
    let timer = 0;
    let active = false;

    const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes("Files"));
    const onBox = (e: DragEvent) => e.target instanceof Node && Boolean(boxRef.current?.contains(e.target));
    const stop = () => {
      window.clearTimeout(timer);
      active = false;
      setDrag("none");
    };

    function over(e: DragEvent) {
      if (!hasFiles(e)) return;
      // Without this, a file let go anywhere on the page would open in the browser.
      e.preventDefault();
      const inside = !handlers.current.disabled && onBox(e);
      if (e.dataTransfer) e.dataTransfer.dropEffect = inside ? "copy" : "none";
      if (handlers.current.disabled) return;
      if (!active) {
        active = true;
        handlers.current.onStart();
      }
      setDrag(inside ? "over" : "page");
      // A safety net for a drag that ends without telling the page.
      window.clearTimeout(timer);
      timer = window.setTimeout(stop, 1000);
    }

    function leave(e: DragEvent) {
      if (!e.relatedTarget) stop();
    }

    function drop(e: DragEvent) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file && !handlers.current.disabled && onBox(e)) handlers.current.onFile(file);
      stop();
    }

    window.addEventListener("dragenter", over);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("dragend", stop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("dragenter", over);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("dragend", stop);
    };
  }, []);

  return { boxRef, drag };
}

export function DropBox({ boxRef, drag, picked, children }: { boxRef: React.RefObject<HTMLDivElement | null>; drag: FileDrag; picked: string | null; children: ReactNode }) {
  const title = drag === "over" ? "Let go to add it" : drag === "page" ? "Drop your file here" : (picked ?? "Drop a .zip or .html file here");

  return (
    <div
      ref={boxRef}
      data-drag={drag}
      className={cn(styles.box, "relative mt-4 flex h-[340px] flex-col items-center justify-center gap-3 rounded-[14px] p-6 text-center sm:h-[420px]")}
    >
      <svg className={styles.border} aria-hidden="true">
        <rect x="1" y="1" rx="13" />
      </svg>

      <span key={drag === "none" && picked ? picked : "idle"} className={cn(styles.badge, drag === "none" && picked && styles.landed)} aria-hidden="true">
        {drag === "none" && picked ? (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path className={styles.tick} d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
          </svg>
        ) : (
          <span className={styles.arrow}>
            <HostingIcon name="upload" />
          </span>
        )}
      </span>

      <p className="m-0 max-w-full break-words text-lg font-extrabold" aria-live="polite">{title}</p>
      <p className="m-0 text-sm text-muted">It needs an index.html. Up to 30 MB after unzipping.</p>
      <div className={cn(styles.actions, "flex flex-wrap justify-center gap-2")}>{children}</div>
    </div>
  );
}
