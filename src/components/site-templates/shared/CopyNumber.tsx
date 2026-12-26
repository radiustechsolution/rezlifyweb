"use client";

import { useState } from "react";

/** A button that copies an account number. */
export function CopyNumber({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="anx-chip anx-btn min-h-10 cursor-pointer px-4 text-[13px] font-bold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value.replace(/\s/g, ""));
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          /* the number is on screen to copy by hand */
        }
      }}
    >
      <span aria-live="polite">{done ? "Copied ✓" : "Copy"}</span>
    </button>
  );
}
