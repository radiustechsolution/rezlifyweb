"use client";

import { useState } from "react";
import { usePicker, type Pictures } from "./pictures";
import { useAway } from "./useAway";

/** The + beside the chat box, for adding pictures to a change. */
export function AddButton({ pictures, disabled }: { pictures: Pictures; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const wrap = useAway<HTMLDivElement>(open, () => setOpen(false));
  const picker = usePicker(pictures, () => setOpen(false));

  return (
    <div className="spot addspot" ref={wrap}>
      {picker.inputs}
      <button type="button" className="round" aria-label="Add pictures" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {open && <div className="pop up">{picker.choices}</div>}
    </div>
  );
}
