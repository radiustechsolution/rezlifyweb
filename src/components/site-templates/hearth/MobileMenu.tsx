"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, isIconKey } from "../shared/icons";
import "./nav.css";
import type { NavLinkView } from "./navItems";

export type MobileStyle = "strip" | "full" | "drawer" | "dropdown" | "bottom";

/** What a link in the bottom bar shows when the owner has not picked an icon. */
const USUAL: Record<string, string> = { home: "home", about: "users", messages: "book", events: "calendar", groups: "users", give: "heart", visit: "pin", contact: "phone", shop: "cart", delivery: "truck" };

const iconFor = (l: NavLinkView): string => {
  if (isIconKey(l.icon)) return l.icon;
  if (l.pageKey && USUAL[l.pageKey]) return USUAL[l.pageKey];
  if (/\/shop([/?#]|$)/.test(l.href)) return "cart";
  if (/wa\.me|whatsapp|chat/i.test(l.href)) return "chat";
  return "star";
};

const bars = <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const cross = <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 4.5l11 11M15.5 4.5l-11 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const away = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * The menu on a phone, in the style the owner chose: a button that opens a full screen, a drawer from the side or a
 * sheet under the bar, or a row of icons along the bottom with the rest under "More". The scroll strip is drawn by the
 * header itself, so it gets nothing here. Only fades and slides are animated, and not at all for people who ask for less motion.
 */
export function MobileMenu({ style, links, buttons }: { style: MobileStyle; links: NavLinkView[]; buttons: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(0);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  // The panels are drawn in the page's own root (which carries its colours): a header with a glass or moving effect would otherwise trap them.
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => { if (style !== "strip") setHost(box.current?.closest(".an-root") ?? box.current?.ownerDocument.body ?? null); }, [style]);
  const into = (node: ReactNode) => (host ? createPortal(node, host) : null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const doc = box.current?.ownerDocument ?? document;
    const html = doc.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const wide = doc.defaultView?.matchMedia("(min-width: 768px)");
    const grew = () => wide?.matches && setOpen(false);
    doc.addEventListener("keydown", esc);
    wide?.addEventListener("change", grew);
    return () => {
      html.style.overflow = before;
      doc.removeEventListener("keydown", esc);
      wide?.removeEventListener("change", grew);
    };
  }, [open]);

  if (style === "strip") return null;

  const list = (
    <nav aria-label="Menu" className="hr-mm-list">
      {links.map((l) => (
        <div key={l.key}>
          <a className="hr-mm-link" href={l.href} onClick={close} aria-current={l.current ? "page" : undefined} {...(l.external ? away : {})}>{l.label}</a>
          {l.children.map((c) => (
            <a key={c.key} className="hr-mm-link hr-mm-sub" href={c.href} onClick={close} aria-current={c.current ? "page" : undefined} {...(c.external ? away : {})}>{c.label}</a>
          ))}
        </div>
      ))}
    </nav>
  );
  const foot = <div className="hr-mm-btns" onClick={close}>{buttons}</div>;
  const closer = <button type="button" className="hr-mm-x" onClick={close} aria-label="Close menu">{cross}</button>;

  if (style === "bottom") {
    // Four fit along the bottom; more than that, or any drop-down, and the last place is "More".
    const more = links.length > 4 || links.some((l) => l.children.length > 0);
    const shown = more ? links.slice(0, 3) : links;
    return (
      <span ref={box} className="contents">
        {into(<>
        <nav aria-label="Menu" className="hr-mb">
          {shown.map((l) => (
            <a key={l.key} href={l.href} aria-current={l.current || l.active ? "page" : undefined} {...(l.external ? away : {})}>
              <Icon name={iconFor(l)} size={22} />
              <span>{l.label}</span>
            </a>
          ))}
          {more && (
            <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(true)}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
              <span>More</span>
            </button>
          )}
        </nav>
        {more && (
          <>
            <div className="hr-mm-back" data-open={open} onClick={close} aria-hidden="true" />
            <div id={id} className="hr-mm hr-mm-sheet" data-open={open} inert={!open} role="dialog" aria-label="Menu">
              <div className="hr-mm-top"><span /> {closer}</div>
              {list}
              {foot}
            </div>
          </>
        )}
        </>)}
      </span>
    );
  }

  const toggle = () => {
    if (!open && style === "dropdown") setTop(box.current?.closest("header")?.getBoundingClientRect().bottom ?? 0);
    setOpen(!open);
  };

  return (
    <span ref={box} className="contents">
      <button type="button" className="hr-mm-toggle" aria-expanded={open} aria-controls={id} aria-label={open ? "Close menu" : "Open menu"} onClick={toggle}>{open && style === "dropdown" ? cross : bars}</button>
      {into(<>
        <div className="hr-mm-back" data-open={open} data-style={style} style={style === "dropdown" ? { top } : undefined} onClick={close} aria-hidden="true" />
        <div id={id} className={`hr-mm hr-mm-${style}`} data-open={open} inert={!open} role="dialog" aria-label="Menu" style={style === "dropdown" ? { top } : undefined}>
          {style !== "dropdown" && <div className="hr-mm-top"><span /> {closer}</div>}
          {list}
          {foot}
        </div>
      </>)}
    </span>
  );
}
