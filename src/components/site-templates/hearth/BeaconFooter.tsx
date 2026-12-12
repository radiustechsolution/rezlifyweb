import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { items, slugHref } from "../anchor/helpers";
import { footerOf } from "../shared/footer";
import { BeaconSubscribe } from "./BeaconSubscribe";

const muted = { color: "var(--an-mu)" } as const;
const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

const ICONS: Record<string, ReactNode> = {
  facebook: <path d="M14 8V6.5c0-.7.3-1 1-1h2V2h-3c-3 0-4.5 1.8-4.5 4.3V8H7v3.5h2.5V22H14V11.5h2.8L17.2 8z" fill="currentColor" />,
  youtube: <path d="M22 8.2a3 3 0 0 0-2-2C18 5.7 12 5.7 12 5.7s-6 0-8 .5a3 3 0 0 0-2 2C1.5 10 1.5 12 1.5 12s0 2 .5 3.8a3 3 0 0 0 2 2c2 .5 8 .5 8 .5s6 0 8-.5a3 3 0 0 0 2-2c.5-1.8.5-3.8.5-3.8s0-2-.5-3.8zM10 15V9l5 3z" fill="currentColor" />,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" /></>,
  x: <path d="M17.8 3h3l-6.5 7.5L22 21h-6l-4.7-6.2L5.9 21h-3l7-8L2.4 3h6.2l4.2 5.6zm-1 16.2h1.7L7.5 4.7H5.7z" fill="currentColor" />,
};

/** Beacon's footer: service times, contact, location and a joined email box, then the copyright, links and social icons. */
export function BeaconFooter({ site, logo }: { site: PublishedSite; logo: ReactNode }) {
  const ft = footerOf(site);
  const { phone, email, address, hours } = site.contact;
  const times = site.pages.flatMap((p) => p.sections).find((s) => s.type === "services");
  const rows = times ? items<{ label?: string; value?: string }>(times.content).filter((r) => r.label || r.value) : [];
  const timeLines = rows.length ? rows.map((r) => [r.label, r.value].filter(Boolean).join(" · ")) : (hours ?? "").split(/\n|;/).map((x) => x.trim()).filter(Boolean);
  const visitPage = site.pages.find((p) => p.key === "visit");
  const head = "mb-1 text-[15px] font-normal";
  const link = "no-underline hover:underline";

  return (
    <footer className="mt-[64px] border-t md:mt-[96px]" style={{ borderColor: "var(--an-line)", background: "var(--an-bg)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-6 gap-y-9 py-12 md:grid-cols-[1fr_1.1fr_1fr_1.5fr] md:gap-10">
        <div className="col-span-2 md:hidden">{logo}</div>
        {timeLines.length > 0 && (
          <div className="flex flex-col gap-2 text-sm" style={muted}>
            <div className={head} style={{ color: "var(--an-tx)" }}>Service times</div>
            {timeLines.map((t, i) => <span key={i}>{t}</span>)}
          </div>
        )}
        {ft.showContact && (
          <div className="flex flex-col gap-2 text-sm" style={muted}>
            <div className={head} style={{ color: "var(--an-tx)" }}>Contact</div>
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>{phone}</a>}
            {email && <a href={`mailto:${email}`} className={link}>{email}</a>}
            {visitPage && <a href={slugHref(site, visitPage.slug)} className={link}>Contact us</a>}
          </div>
        )}
        {address && (
          <div className="flex flex-col gap-2 text-sm" style={muted}>
            <div className={head} style={{ color: "var(--an-tx)" }}>Location</div>
            <span>{address}</span>
          </div>
        )}
        <div className="col-span-2 flex flex-col gap-2 text-sm md:col-span-1">
          <div className={head}>Stay connected</div>
          <BeaconSubscribe site={site.name ?? ""} enabled={!site.basePath} />
          <span className="text-[13px]">Subscribe to our newsletter for updates.</span>
        </div>
      </div>
      <div className="an-wrap"><div className="flex flex-wrap items-center justify-between gap-4 border-t pb-8 pt-5 text-[13px]" style={{ borderColor: "var(--an-line)" }}>
        <span className="flex flex-col gap-0.5">
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url} className="no-underline" style={muted}>{ft.credit.text}</a>}
        </span>
        {ft.links.length > 0 && <span className="flex flex-wrap gap-x-4">{ft.links.map((l) => <a key={l.url} href={l.url} className={link}>{l.label}</a>)}</span>}
        {ft.showSocial && site.social.length > 0 && (
          <span className="flex flex-wrap items-center gap-4">
            {site.social.map((s) => (
              <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={label(s.platform)} className="inline-flex text-inherit no-underline">
                {ICONS[s.platform] ? <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">{ICONS[s.platform]}</svg> : <span>{label(s.platform)}</span>}
              </a>
            ))}
          </span>
        )}
      </div></div>
    </footer>
  );
}
