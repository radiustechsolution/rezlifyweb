import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { slugHref } from "../anchor/helpers";
import { footerOf, FooterLinks } from "../shared/footer";

const muted = { color: "var(--an-mu)" } as const;
const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

/** Shelf's footer: one soft gray panel with the author's name, the pages, the social links and the contact details, then the copyright. */
export function ShelfFooter({ site, logo }: { site: PublishedSite; logo: ReactNode }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email, address } = site.contact;
  const head = "text-sm font-semibold";
  const link = "no-underline hover:underline";
  const cols = [ft.showMenu && menu.length > 0, ft.showSocial && site.social.length > 0, ft.showContact && Boolean(phone || email || address)].filter(Boolean).length;

  return (
    <footer className="sh-foot" style={ft.style}>
      <div className="an-wrap">
        <div className="sh-foot-panel">
          <div className="sh-foot-grid" data-cols={cols}>
            <div className="sh-foot-about">
              {logo}
              {ft.tagline && <p className="m-0 max-w-[320px] text-sm leading-[1.7]" style={muted}>{ft.tagline}</p>}
            </div>
            {ft.showMenu && menu.length > 0 && (
              <div className="flex flex-col gap-2.5 text-sm" style={muted}>
                <strong className={head} style={{ color: "var(--an-tx)" }}>Pages</strong>
                {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className={link}>{p.title}</a>)}
                {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className={link}>Check an order</a>}
              </div>
            )}
            {ft.showSocial && site.social.length > 0 && (
              <div className="flex flex-col gap-2.5 text-sm" style={muted}>
                <strong className={head} style={{ color: "var(--an-tx)" }}>Follow</strong>
                {site.social.map((s) => <a key={s.platform} href={s.url} className={link} target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
              </div>
            )}
            {ft.showContact && Boolean(phone || email || address) && (
              <div className="flex flex-col gap-2.5 text-sm" style={muted}>
                <strong className={head} style={{ color: "var(--an-tx)" }}>Contact</strong>
                {email && <a href={`mailto:${email}`} className={link}>{email}</a>}
                {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>{phone}</a>}
                {address && <span>{address}</span>}
              </div>
            )}
          </div>
          {ft.links.length > 0 && <FooterLinks links={ft.links} wrap={false} />}
        </div>
        <div className="sh-foot-base" style={muted}>
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url} className="no-underline" style={muted}>{ft.credit.text}</a>}
        </div>
      </div>
    </footer>
  );
}
