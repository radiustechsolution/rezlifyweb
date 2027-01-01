"use client";

import { useEffect, useRef, useState } from "react";
import { aiHref, mainHref } from "@/lib/ai-host";

/** Each of these fills the message box with a request to start from. */
export const FOR = [
  ["Small businesses", "Shops, food and services.", "A website for my shop, with what we sell, prices and ordering on WhatsApp."],
  ["Churches", "Service times and sermons.", "A website for our church with service times, sermons and giving."],
  ["Schools", "Admissions made clear.", "A website for our school with classes, admissions and contact details."],
  ["Founders", "Show the idea early.", "A landing page for my new product, with what it does and a way to join."],
  ["Creatives", "Let the work speak.", "A portfolio website showing my best work."],
  ["Event hosts", "One page for the day.", "A website for our event with the date, venue, speakers and how to attend."],
] as const;

/** Built when drawn: the main site's address depends on where we are running. */
const products = () => [
  ["Studio", "Run your business website.", "https://studio.rezlify.com"],
  ["Events", "Sell and check tickets.", "https://events.rezlify.com"],
  ["Meet", "Video calls in your browser.", "https://meet.rezlify.com"],
  ["Marketplace", "Buy, sell and hire.", mainHref("/")],
  ["Help", "Answers about Rezlify AI.", aiHref("/help")],
] as const;

export { products };

export function TopMenu({ onPick }: { onPick: (ask: string) => void }) {
  const [open, setOpen] = useState<"for" | "more" | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", away);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", away);
    };
  }, [open]);

  return (
    <div className="links" ref={wrap}>
      <button aria-expanded={open === "for"} onClick={() => setOpen(open === "for" ? null : "for")}>
        Made for <i aria-hidden="true">&#8964;</i>
      </button>
      <button aria-expanded={open === "more"} onClick={() => setOpen(open === "more" ? null : "more")}>
        More from Rezlify <i aria-hidden="true">&#8964;</i>
      </button>
      <a href={aiHref("/help")}>Help</a>

      {open === "for" && (
        <div className="mega">
          <div>
            <h3>Who is building?</h3>
            <div className="cols">
              {FOR.map(([name, line, ask]) => (
                <button
                  key={name}
                  onClick={() => {
                    onPick(ask);
                    setOpen(null);
                  }}
                >
                  <b>{name}</b>
                  <span>{line}</span>
                </button>
              ))}
            </div>
          </div>
          <section className="note">
            <h3>Good to know</h3>
            <p>Pick one and we fill in the box for you. Change the words to suit you, then send.</p>
          </section>
        </div>
      )}

      {open === "more" && (
        <div className="mega">
          <div>
            <h3>One account for all</h3>
            <div className="cols">
              {products().map(([name, line, href]) => (
                <a key={name} href={href}>
                  <b>{name}</b>
                  <span>{line}</span>
                </a>
              ))}
            </div>
          </div>
          <section className="note">
            <h3>Also on Rezlify</h3>
            <p>Having an event? Sell tickets and check guests in at the door.</p>
            <a className="learn" href="https://events.rezlify.com">
              See Events &rsaquo;
            </a>
          </section>
        </div>
      )}
    </div>
  );
}
