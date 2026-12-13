import type { CSSProperties } from "react";
import "./nav.css";
import { NavDropdown } from "./NavDropdown";
import type { NavButtonView, NavLinkView } from "./navItems";

const fill: CSSProperties = { background: "var(--an-btn)", color: "var(--an-btnt)" };
const away = { target: "_blank", rel: "noopener noreferrer" } as const;

/** The links across the top: plain words, or a drop-down where there are pages under one. */
export function NavLinks({ links }: { links: NavLinkView[] }) {
  return (
    <>
      {links.map((l) =>
        l.children.length > 0 ? (
          <NavDropdown key={l.key} title={l.label} href={l.href} current={l.current} active={l.active} external={l.external} items={l.children.map((c) => ({ key: c.key, href: c.href, title: c.label, current: c.current, external: c.external }))} />
        ) : (
          <a key={l.key} href={l.href} aria-current={l.current ? "page" : undefined} style={l.current ? { color: "var(--an-tx)" } : undefined} {...(l.external ? away : {})}>{l.label}</a>
        ),
      )}
    </>
  );
}

/** The buttons the owner put in the menu, filled or outlined. */
export function NavButtons({ buttons }: { buttons: NavButtonView[] }) {
  return (
    <>
      {buttons.map((b) => (
        <a key={b.key} href={b.href} {...(b.external ? away : {})} className={`an-btn hr-btn inline-flex min-h-[40px] items-center gap-2 !px-3.5 text-[13px] no-underline md:min-h-[42px] md:!px-5 md:text-[15px]${b.look === "outline" ? " hr-nav-line border-[1.5px]" : ""}`} style={b.look === "filled" ? fill : undefined}>
          {b.label}
        </a>
      ))}
    </>
  );
}
