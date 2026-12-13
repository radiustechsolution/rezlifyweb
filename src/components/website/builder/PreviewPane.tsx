"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LoaderMark } from "./BuilderLoading";
import { endEditing, highlightSection, onFormatState, wirePreview, type FormatState, type PickHow } from "./previewBridge";
import { FormatBar } from "./FormatBar";
import type { Run } from "@/lib/rich";

export type Device = "desktop" | "tablet" | "phone";
export const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1280, tablet: 820, phone: 390 };
const LABELS: Record<Device, string> = { desktop: "Desktop", tablet: "Tablet", phone: "Phone" };

/**
 * The website as visitors will see it, always on. The page is drawn at the chosen device's real width
 * and shrunk to fit, so a desktop page looks like a desktop page even in a narrow column.
 */
export function PreviewPane({ src, version, device, onDevice, address, selectedId = null, onSelectSection, onEditText, onBar, wordsOf }: { src: string; version: number; device: Device; onDevice: (d: Device) => void; address?: string; selectedId?: number | null; onSelectSection?: (id: number, how?: PickHow) => void; onEditText?: (id: number, key: string, value: string, runs?: Run[] | null) => void; onBar?: (which: "menu" | "footer", probe?: boolean) => boolean; wordsOf?: (id: number) => Record<string, string> | null }) {
  const box = useRef<HTMLDivElement>(null);
  // Always the latest, so the listeners inside the preview never act on an old choice.
  const live = useRef({ selectedId, onSelectSection, onEditText, onBar, wordsOf });
  live.current = { selectedId, onSelectSection, onEditText, onBar, wordsOf };
  // A tap in the preview already shows the section, so only a choice made elsewhere scrolls to it.
  const tapped = useRef(false);
  const stops = useRef(new Map<Document, () => void>());
  // Set while words that can be formatted are being typed over: the bar shows then.
  const [format, setFormat] = useState<FormatState | null>(null);
  useEffect(() => onFormatState(setFormat), []);
  const formatting = format !== null;
  // A click anywhere else in the builder ends the typing and saves it.
  useEffect(() => {
    if (!formatting) return;
    const down = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-format-bar]")) endEditing();
    };
    window.addEventListener("pointerdown", down, true);
    return () => window.removeEventListener("pointerdown", down, true);
  }, [formatting]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // What is on screen now, and what is loading behind it. A new version loads out of sight and only
  // replaces the old one once it is ready, so the preview never goes blank. Same scroll spot, too.
  const [shown, setShown] = useState("");
  const target = `${src}${src.includes("?") ? "&" : "?"}v=${version}`;
  const pending = target !== shown ? target : null;
  const keys = [shown, pending].filter((k): k is string => !!k);
  // Opening another page of the website (not just showing a change to this one): say so over the old page.
  const pathOf = (key: string) => key.split("?")[0];
  const switching = pending !== null && shown !== "" && pathOf(pending) !== pathOf(shown);

  function listen(loaded: HTMLIFrameElement) {
    try {
      const doc = loaded.contentDocument;
      if (!doc || stops.current.has(doc)) return;
      stops.current.set(doc, wirePreview(doc, () => ({ select: (id, how) => { tapped.current = true; live.current.onSelectSection?.(id, how); }, edit: (id, key, value, runs) => live.current.onEditText?.(id, key, value, runs), bar: (which, probe) => live.current.onBar?.(which, probe) ?? false, words: (id) => live.current.wordsOf?.(id) ?? null })));
      highlightSection(doc, live.current.selectedId);
    } catch {
      // A page we cannot read just keeps working as a plain preview.
    }
  }

  // Show the chosen section in the page on screen; scroll to it when it was chosen from the list.
  useEffect(() => {
    const doc = box.current?.querySelector<HTMLIFrameElement>("iframe:not([data-pending])")?.contentDocument;
    if (!doc) return;
    const fromTap = tapped.current;
    tapped.current = false;
    highlightSection(doc, selectedId, selectedId !== null && !fromTap);
  }, [selectedId, shown]);

  function ready(key: string, loaded: HTMLIFrameElement) {
    if (key !== target) return;
    listen(loaded);
    try {
      const old = box.current?.querySelector<HTMLIFrameElement>("iframe:not([data-pending])");
      const y = old?.contentWindow?.scrollY ?? 0;
      if (y > 0) loaded.contentWindow?.scrollTo(0, y);
    } catch {
      // Keep the top of the page if the old one can't be read.
    }
    setShown(key);
  }

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  const deviceWidth = DEVICE_WIDTHS[device];
  const scale = size.w > 0 ? Math.min(1, (size.w - 24) / deviceWidth) : 0;
  const frameWidth = deviceWidth * scale;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[18px] border border-line bg-sand shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-card px-3 py-2">
        <div className="inline-flex rounded-[10px] bg-sand p-0.5 lg:hidden" role="group" aria-label="Screen size">
          {(Object.keys(DEVICE_WIDTHS) as Device[]).map((d) => (
            <button key={d} type="button" aria-pressed={device === d} onClick={() => onDevice(d)} className={cn("h-8 rounded-[8px] px-3 text-[13px] font-semibold", device === d ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {LABELS[d]}
            </button>
          ))}
        </div>
        {address && <span className="hidden min-w-0 flex-1 truncate rounded-full bg-sand px-3 py-1 text-center text-[12px] text-muted sm:block">{address}</span>}
        <a href={src} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-muted underline underline-offset-2 hover:text-ink">
          Open full size
        </a>
      </div>

      {format && <FormatBar state={format} />}

      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] [background-size:18px_18px]">
        {scale > 0 && (
          <div className="relative mx-auto mt-3 overflow-hidden rounded-[14px] border border-line-strong bg-white shadow-lift" style={{ width: frameWidth, height: Math.max(size.h - 24, 0) }}>
            {keys.map((key) => (
              <iframe
                key={key}
                data-pending={key === pending ? "" : undefined}
                title="Website preview"
                src={key}
                tabIndex={-1}
                onLoad={(e) => ready(key, e.currentTarget)}
                className={cn("absolute left-0 top-0 block border-0 bg-white", key === pending && "invisible")}
                style={{ width: deviceWidth, height: Math.max(size.h - 24, 0) / scale, transform: `scale(${scale})`, transformOrigin: "top left" }}
              />
            ))}
            {shown === "" && (
              <div aria-hidden="true" className="absolute inset-0 flex flex-col gap-3 bg-white p-4">
                <span className="h-9 w-full animate-pulse rounded-full bg-zinc-200 motion-reduce:animate-none" />
                <span className="min-h-0 flex-1 animate-pulse rounded-[14px] bg-zinc-200 motion-reduce:animate-none" />
                <span className="h-4 w-2/3 animate-pulse rounded bg-zinc-200 motion-reduce:animate-none" />
                <span className="h-4 w-1/2 animate-pulse rounded bg-zinc-200 motion-reduce:animate-none" />
              </div>
            )}
            {(shown === "" || switching) && (
              <div role="status" aria-live="polite" className="absolute inset-0 z-10 flex items-center justify-center bg-card/45 backdrop-blur-md">
                <LoaderMark size="sm" label={shown === "" ? "Loading your preview…" : "Opening the page…"} />
              </div>
            )}
            {pending && shown !== "" && !switching && (
              <span role="status" className="absolute bottom-2 right-2 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white shadow-lift">Updating…</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
