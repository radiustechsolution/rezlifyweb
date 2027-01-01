"use client";

import { useEffect, useRef } from "react";

/** The box people write in. With `tools`, it has a second row of buttons under the text. */
export function Composer({ value, onValue, onSubmit, disabled, placeholder, tools, tray, add }: { value: string; onValue: (v: string) => void; onSubmit: () => void; disabled: boolean; placeholder: string; tools?: React.ReactNode; tray?: React.ReactNode; add?: React.ReactNode }) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Grow with what is typed, up to a few lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    if (value) el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

  const send = (
    <button className="send" aria-label="Send" disabled={disabled}>
      &#8593;
    </button>
  );

  return (
    <form
      className={tools ? "composer tall" : add ? "composer chat" : "composer"}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && value.trim()) onSubmit();
      }}
    >
      {tray}
      {add}
      <textarea
        ref={box}
        rows={tools ? 1 : 2}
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
      {tools ? (
        <div className="bar">
          {tools}
          {send}
        </div>
      ) : (
        send
      )}
    </form>
  );
}
