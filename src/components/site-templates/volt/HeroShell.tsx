"use client";

import { useState, type ReactNode } from "react";

/** The big hero panel: a soft glow of the main colour follows the mouse over it. */
export function HeroShell({ children, still }: { children: ReactNode; still?: boolean }) {
  const [at, setAt] = useState({ x: 420, y: 300 });
  return (
    <section
      id="top"
      onMouseMove={still ? undefined : (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setAt({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) });
      }}
      className="an-bleed relative isolate mt-4 overflow-hidden rounded-[28px] border p-5 md:rounded-[36px] md:p-12"
      style={{
        background: "var(--an-card)",
        borderColor: "var(--an-line)",
        backgroundImage: `radial-gradient(560px circle at ${at.x}px ${at.y}px, color-mix(in srgb, var(--an-btn) 16%, transparent), transparent 62%), radial-gradient(var(--an-ph-dot) 1px, transparent 1.2px)`,
        backgroundSize: "100% 100%, 16px 16px",
      }}
    >
      <div className="mx-auto max-w-[1232px]">{children}</div>
    </section>
  );
}
