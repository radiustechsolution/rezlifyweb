"use client";

import { useEffect, useRef } from "react";

/** The box people write in. */
export function Composer({ value, onValue, onSubmit, disabled, placeholder }: { value: string; onValue: (v: string) => void; onSubmit: () => void; disabled: boolean; placeholder: string }) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Grow with what is typed, up to a few lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    if (value) el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && value.trim()) onSubmit();
      }}
    >
      <textarea
        ref={box}
        rows={2}
        maxLength={2000}
        aria-label="Your request"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <button className="send" aria-label="Send" disabled={disabled}>
        &#8593;
      </button>
    </form>
  );
}
