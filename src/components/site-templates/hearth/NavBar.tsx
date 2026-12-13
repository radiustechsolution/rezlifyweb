import type { ReactNode } from "react";
import type { SiteNav } from "@/lib/server/sites";
import "./nav.css";
import { NavLinks } from "./NavParts";
import type { NavLinkView } from "./navItems";

export type NavLayout = NonNullable<SiteNav["layout"]>;

const desk = "hr-nav hidden gap-7 md:flex";

/**
 * The top of the page in the layout the owner chose. The logo, the links and the buttons are the same in all of them;
 * only where they sit changes. On a phone every layout is the same: the logo and buttons on a row, with the links
 * under them.
 */
export function NavBar({ layout, logo, links, actions }: { layout: NavLayout; logo: ReactNode; links: NavLinkView[]; actions: ReactNode }) {
  if (layout === "centered") {
    return (
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 md:flex-col md:gap-y-4 md:py-6">
        {logo}
        <div className="contents md:flex md:items-center md:gap-10">
          <nav aria-label="Pages" className={desk}><NavLinks links={links} /></nav>
          {actions}
        </div>
      </header>
    );
  }

  if (layout === "split") {
    const half = Math.ceil(links.length / 2);
    return (
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-x-10 md:py-5">
        <div className="order-1 md:order-2">{logo}</div>
        <nav aria-label="Pages" className={`${desk} order-2 justify-end md:order-1`}><NavLinks links={links.slice(0, half)} /></nav>
        <div className="order-3 flex items-center gap-7">
          <nav aria-label="More pages" className={desk}><NavLinks links={links.slice(half)} /></nav>
          {actions}
        </div>
      </header>
    );
  }

  // Classic, pill and floating share one arrangement; their looks come from the page's layout class.
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 md:py-5">
      {logo}
      <nav aria-label="Pages" className={desk}><NavLinks links={links} /></nav>
      {actions}
    </header>
  );
}
