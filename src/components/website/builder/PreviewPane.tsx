"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Device = "desktop" | "tablet" | "phone";
export const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1280, tablet: 820, phone: 390 };
const LABELS: Record<Device, string> = { desktop: "Desktop", tablet: "Tablet", phone: "Phone" };

/**
 * The website as visitors will see it, always on. The page is drawn at the chosen device's real width
 * and shrunk to fit, so a desktop page looks like a desktop page even in a narrow column.
 */
export function PreviewPane({ src, device, onDevice, address }: { src: string; device: Device; onDevice: (d: Device) => void; address?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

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

      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] [background-size:18px_18px]">
        {scale > 0 && (
          <div className="mx-auto mt-3 overflow-hidden rounded-[14px] border border-line-strong bg-white shadow-lift" style={{ width: frameWidth, height: Math.max(size.h - 24, 0) }}>
            <iframe
              title="Website preview"
              src={src}
              tabIndex={-1}
              className="block border-0 bg-white"
              style={{ width: deviceWidth, height: Math.max(size.h - 24, 0) / scale, transform: `scale(${scale})`, transformOrigin: "top left" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
