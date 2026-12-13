"use client";

import { useEffect, useRef, useState } from "react";

type Child = { key: string; href: string; title: string; current: boolean; external?: boolean };

const away = { target: "_blank", rel: "noopener noreferrer" } as const;

/** A menu item with pages under it. Opens on hover, on keyboard focus and on a tap of the arrow; Escape or a click elsewhere closes it. */
export function NavDropdown({ title, href, current, active, external, items }: { title: string; href: string; current: boolean; active: boolean; external?: boolean; items: Child[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const kind = useRef("mouse");

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <span
      ref={box}
      className="hr-dd"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => {
        if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}>
      <a href={href} aria-current={current ? "page" : undefined} style={current || active ? { color: "var(--an-tx)" } : undefined} {...(external ? away : {})}>{title}</a>
      <button type="button" className="hr-dd-btn" aria-expanded={open} aria-label={`${title} pages`} onPointerDown={(e) => { kind.current = e.pointerType; }} onClick={() => setOpen((v) => (kind.current === "mouse" ? true : !v))}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform .15s" }}>
          <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="hr-dd-panel">
          <div>
            {items.map((c) => (
              <a key={c.key} href={c.href} aria-current={c.current ? "page" : undefined} {...(c.external ? away : {})}>{c.title}</a>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
