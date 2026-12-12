"use client";

import { useState, type ReactNode } from "react";

/** The small notice card at the bottom of the welcome. A visitor can close it. */
export function BeaconNotice({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="bc-notice" role="status">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[16px] font-bold">
          <span aria-hidden="true" className="bc-info">i</span>
          <span>{title}</span>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close notice" className="bc-x">✕</button>
      </div>
      <div className="mt-2 text-[15px] leading-[1.5]" style={{ color: "rgba(255,255,255,.86)" }}>{children}</div>
    </div>
  );
}
