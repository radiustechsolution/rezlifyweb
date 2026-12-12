import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { safeUrl, slugHref } from "../anchor/helpers";
import { footerOf, FooterLinks } from "../shared/footer";
import { LumenSubscribe } from "./LumenSubscribe";

const muted = { color: "var(--an-mu)" } as const;
const head = "text-[15px] font-extrabold";
const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

/** Up to four of the church's own photos, found in its sections, for the small photo grid. */
function photosOf(site: PublishedSite): string[] {
  const found: string[] = [];
  const add = (v: unknown) => {
    const url = safeUrl(v);
    if (url && !found.includes(url)) found.push(url);
  };
  for (const page of site.pages) {
    for (const s of page.sections) {
      const c = s.content ?? {};
      add(c.photo);
      if (Array.isArray(c.photos)) c.photos.forEach(add);
      if (Array.isArray(c.items)) (c.items as Record<string, unknown>[]).forEach((row) => add(row?.photo));
    }
  }
  return found.slice(0, 4);
}

/** Lumen's footer: the church's name and address with a small email box, two link columns, a photo grid and a bottom line with social links. */
export function LumenFooter({ site, logo }: { site: PublishedSite; logo: ReactNode }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const half = Math.ceil(menu.length / 2);
  const photoPage = site.pages.find((p) => p.sections.some((s) => s.type === "albums"));
  const { phone, email, address, hours } = site.contact;
  const photos = photosOf(site);
  const insta = site.social.find((s) => s.platform === "instagram");
  const cells = [0, 1, 2, 3].map((i) => photos[i] ?? null);
  const link = "no-underline hover:underline";

  return (
    <footer className="mt-[64px] border-t md:mt-[96px]" style={{ borderColor: "var(--an-line)", background: "var(--an-card2)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-6 gap-y-9 py-12 md:grid-cols-[1.5fr_.8fr_.8fr_1.2fr] md:gap-10">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          {logo}
          {ft.tagline && <p className="m-0 max-w-[340px] text-sm leading-[1.7]" style={muted}>{ft.tagline}</p>}
          {(address || hours) && <p className="m-0 max-w-[340px] text-sm leading-[1.7]" style={muted}>{[address, hours].filter(Boolean).join(" · ")}</p>}
          <div className="mt-1 max-w-[380px]">
            <LumenSubscribe site={site.name ?? ""} enabled={!site.basePath} />
          </div>
        </div>
        {ft.showMenu && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className={head} style={{ color: "var(--an-tx)" }}>Resources</strong>
            {menu.slice(0, half).map((p) => <a key={p.key} href={slugHref(site, p.slug)} className={link}>{p.title}</a>)}
            {photoPage && <a href={`${slugHref(site, photoPage.slug)}#photos`} className={link}>Photos</a>}
            {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className={link}>Check an order</a>}
          </div>
        )}
        {(ft.showMenu || ft.showContact) && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className={head} style={{ color: "var(--an-tx)" }}>Connect</strong>
            {ft.showMenu && menu.slice(half).map((p) => <a key={p.key} href={slugHref(site, p.slug)} className={link}>{p.title}</a>)}
            {ft.showContact && phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>{phone}</a>}
            {ft.showContact && email && <a href={`mailto:${email}`} className={link}>{email}</a>}
          </div>
        )}
        {ft.showSocial && (
          <div className="col-span-2 md:col-span-1">
            <strong className={head} style={{ color: "var(--an-tx)" }}>{insta ? "Follow on Instagram" : "Photos"}</strong>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {cells.map((url, i) => {
                const pic = (
                  <div className="hr-pic h-[72px] !rounded-[14px] md:h-[84px]" role={url ? undefined : "img"} aria-label={url ? undefined : "Photo placeholder: your church"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
                  </div>
                );
                return insta ? <a key={i} href={insta.url} target="_blank" rel="noopener noreferrer" aria-label="Open Instagram">{pic}</a> : <div key={i}>{pic}</div>;
              })}
            </div>
          </div>
        )}
      </div>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap flex flex-wrap items-center justify-between gap-3 border-t pb-8 pt-5 text-[13px]" style={{ ...muted, borderColor: "var(--an-line)" }}>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
        </span>
        {ft.showSocial && site.social.length > 0 && (
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            {site.social.map((s) => <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className={link}>{label(s.platform)}</a>)}
          </span>
        )}
      </div>
    </footer>
  );
}
