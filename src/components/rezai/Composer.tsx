"use client";

import { useEffect, useRef } from "react";

/** The box people write in. With `tools`, it has a second row of buttons under the text. */
export function Composer({ value, onValue, onSubmit, disabled, placeholder, tools, tray, onStop }: { value: string; onValue: (v: string) => void; onSubmit: () => void; disabled: boolean; placeholder: string; tools?: React.ReactNode; tray?: React.ReactNode; onStop?: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Grow with what is typed, up to a few lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    if (value) el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

  const send = (
    <>
      {/* While something is being built, the round button stops it. Send comes back once they type. */}
      {onStop && (
        <button type="button" className="send stop" aria-label="Stop building" title="Stop building" onClick={onStop}>
          <i />
        </button>
      )}
      {(!onStop || value.trim()) && (
        <button className="send" aria-label="Send" disabled={disabled}>
          &#8593;
        </button>
      )}
    </>
  );

  return (
    <form
      className={tools ? "composer tall" : "composer"}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && value.trim()) onSubmit();
      }}
    >
      {tray}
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
