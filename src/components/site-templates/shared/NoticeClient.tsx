"use client";

import { useSyncExternalStore, useState } from "react";

/** A notice that sits at the bottom corner of the screen until the visitor closes it. */
export function Floating({ id, remember, children }: { id: string; /** Off in previews, so the owner can always see it. */ remember: boolean; children: React.ReactNode }) {
  const [closed, setClosed] = useState(false);
  const seen = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return remember && sessionStorage.getItem(id) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  if (closed || seen) return null;
  return (
    <div className="anx-float anx-card shadow-[0_18px_50px_rgba(0,0,0,0.18)]" role="region" aria-label="Notice">
      <button
        type="button"
        aria-label="Close this notice"
        className="anx-float-close"
        onClick={() => {
          setClosed(true);
          try {
            if (remember) sessionStorage.setItem(id, "1");
          } catch {
            /* closing still works without it */
          }
        }}
      >
        ✕
      </button>
      {children}
    </div>
  );
}
