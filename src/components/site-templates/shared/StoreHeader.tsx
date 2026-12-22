import type { CSSProperties, ReactNode } from "react";
import type { PublishedPage, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { chatHref, headerContent, shopLink, slugHref } from "../anchor/helpers";
import { BasketButton } from "../anchor/Basket";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import { NavDropdown } from "../hearth/NavDropdown";
import type { NavLinkView } from "../hearth/navItems";
import { navLook } from "../hearth/navLook";
import { SiteButton } from "./btn";
import { ext, navFor } from "./navFor";
import { SiteMark } from "./SiteMark";
import "./store-nav.css";

const fill = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const line = { borderColor: "var(--an-line)" } as const;
const BUTTON = "hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]";

/** The links on a computer, with a drop-down where there are pages under one. */
function DeskLinks({ links, className, rest, now }: { links: NavLinkView[]; className?: string; rest?: CSSProperties; now: CSSProperties }) {
  return (
    <nav aria-label="Pages" className={cn("sn-links hidden flex-wrap items-center text-[15px] font-semibold md:flex", className)} style={rest}>
      {links.map((l) =>
        l.children.length > 0 ? (
          <NavDropdown key={l.key} title={l.label} href={l.href} current={l.current} active={l.active} external={l.external} items={l.children.map((c) => ({ key: c.key, href: c.href, title: c.label, current: c.current, external: c.external }))} />
        ) : (
          <a key={l.key} href={l.href} {...ext(l)} style={l.current ? now : undefined} aria-current={l.current ? "page" : undefined}>
            {l.label}
          </a>
        ),
      )}
    </nav>
  );
}

/**
 * The top of an online shop, shared by the shop designs. `kind` is how the design arranges it when the owner has not
 * chosen a menu style: "search" has a search box beside the logo, "inline" has the links beside the logo, and
 * "fashion" has the logo in the middle. The centred, split and pill styles change where things sit on a computer;
 * a phone shows the logo and button on one row in all of them.
 */
export function StoreHeader({ site, page, kind, button, search }: {
  site: PublishedSite;
  page: PublishedPage;
  kind: "search" | "inline" | "fashion";
  /** What the button says and does until the owner sets it: the shop when there are products, or a chat. */
  button: "chat" | "order" | "shop";
  /** The design's class for its search box, when it has one. */
  search?: string;
}) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu));
  const menu = nav.links;
  const tree = nav.tree;
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const layout = site.nav?.layout ?? "classic";
  const shop = button !== "chat" && (site.products?.length ?? 0) > 0;
  const label = shop ? (button === "shop" ? "Shop now" : "Order now") : "Chat on Rezlify";
  const href = shop ? shopLink(site) : chatHref(site);
  const buttons = nav.buttons ? (
    nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel={label} fallbackHref={href} className={BUTTON} filled={fill} />)
  ) : (
    <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel={label} fallbackHref={href} className={BUTTON} filled={fill} />
  );
  const look = navLook(site.nav);
  // A menu the owner set up shows even with one link; the usual menu needs more than the home page.
  const show = menu.length > (nav.buttons ? 0 : 1);
  const now = kind === "fashion" ? { color: "var(--an-tx)", textDecoration: "underline", textUnderlineOffset: 8 } : { color: "var(--an-act)" };
  const rest = kind === "inline" ? undefined : muted;
  const pill = layout === "pill";

  const logo = (size: string) => (
    <a href={slugHref(site, "")} className={cn("an-big flex min-w-0 items-center gap-2 no-underline", size)}>
      <SiteMark site={site} />
    </a>
  );
  const actions = (
    <div className="flex items-center justify-end gap-2">
      <BasketButton />
      <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
      <MobileMenu style={mm} links={tree} buttons={buttons} />
    </div>
  );
  const strip = (className: string, style?: CSSProperties) =>
    show && mm === "strip" ? (
      <nav aria-label="Pages" className={cn("flex gap-1 overflow-x-auto text-[15px] font-semibold md:hidden", className)} style={{ ...style, scrollbarWidth: "none" }}>
        {menu.map((p) => (
          <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 shrink-0 items-center px-3.5 no-underline" style={p.current ? (kind === "search" ? now : { ...now, textDecoration: "underline", textUnderlineOffset: 6 }) : rest} aria-current={p.current ? "page" : undefined}>
            {p.label}
          </a>
        ))}
      </nav>
    ) : null;
  const searchForm = (className: string, placeholder: string, sign: string) =>
    search ? (
      <form action={shopLink(site)} method="get" role="search" className={cn(search, className)}>
        <input name="q" type="search" maxLength={80} placeholder={placeholder} aria-label="Search products" />
        <button type="submit" aria-label="Search">{sign}</button>
      </form>
    ) : null;
  const bar = (children: ReactNode) => (
    <div className={cn("hr-bar nv-d", pill ? "nv-pillbar" : "nv-flat", look.className)} {...look.attrs} style={look.style}>
      {children}
    </div>
  );

  if (layout === "centered" || layout === "split" || pill) {
    const half = Math.ceil(tree.length / 2);
    // Under the bar: the phone's strip of links, then the search box.
    const below = (
      <>
        {strip("mt-2")}
        {kind === "fashion"
          ? searchForm("hidden w-full md:mx-auto md:mb-3 md:flex md:max-w-[460px]", "Search", "⌕")
          : searchForm("mb-3 mt-2 w-full md:mx-auto md:max-w-[520px]", "Search products", "Search")}
      </>
    );
    if (layout === "centered") {
      return bar(
        <>
          <header className="flex items-center justify-between gap-3 py-3 md:flex-col md:justify-center md:py-5">
            {logo("text-2xl md:text-[28px]")}
            <div className="contents md:flex md:flex-wrap md:items-center md:justify-center md:gap-6">
              {show && <DeskLinks links={tree} rest={rest} now={now} className="justify-center" />}
              {actions}
            </div>
          </header>
          {below}
        </>,
      );
    }
    if (layout === "split") {
      return bar(
        <>
          <header className="flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6 md:py-5">
            <div className="order-2 hidden justify-end md:order-1 md:flex">{show && <DeskLinks links={tree.slice(0, half)} rest={rest} now={now} className="justify-end" />}</div>
            <div className="order-1 min-w-0 md:order-2">{logo("text-2xl md:text-[28px]")}</div>
            <div className="order-3 flex items-center justify-between gap-3">
              <div>{show && <DeskLinks links={tree.slice(half)} rest={rest} now={now} />}</div>
              {actions}
            </div>
          </header>
          {below}
        </>,
      );
    }
    return bar(
      <>
        <header className="nv-pill sn-pill mt-3 flex items-center justify-between gap-3">
          {logo("text-xl md:text-2xl")}
          {show && <DeskLinks links={tree} rest={rest} now={now} className="justify-center" />}
          {actions}
        </header>
        {below}
      </>,
    );
  }

  if (kind === "search") {
    return bar(
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 py-3 md:gap-x-6 md:py-5">
        {logo("text-xl md:text-2xl")}
        {searchForm("order-last w-full md:order-none md:max-w-[460px] md:flex-1", "Search products", "Search")}
        {actions}
        {strip("w-full border-t pt-1", line)}
        {show && <DeskLinks links={tree} rest={rest} now={now} className="order-last w-full border-t pt-1" />}
      </header>,
    );
  }

  if (kind === "fashion") {
    return bar(
      <header className="py-3 md:py-5">
        <div className="grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
          {searchForm("hidden w-full max-w-[300px] md:flex", "Search", "⌕")}
          <div className="min-w-0 md:justify-self-center">{logo("text-2xl md:text-[28px]")}</div>
          {actions}
        </div>
        {strip("mt-2")}
        {show && <DeskLinks links={tree} rest={rest} now={now} className="mt-3 justify-center" />}
      </header>,
    );
  }

  return bar(
    <header className="py-3 md:py-5">
      <div className="flex items-center justify-between gap-3">
        {logo("text-2xl md:text-[26px]")}
        {show && <DeskLinks links={tree} now={now} />}
        {actions}
      </div>
      {strip("mt-2")}
    </header>,
  );
}
