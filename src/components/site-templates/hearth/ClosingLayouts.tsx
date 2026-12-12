import type { PublishedSite } from "@/lib/server/sites";
import { pageHref, slugHref, text } from "../anchor/helpers";
import { footerOf, FooterLinks } from "../shared/footer";
import { SiteButton } from "../shared/btn";
import { SiteMark } from "../shared/SiteMark";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const fill = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

/** A banner with one invitation and a button. */
export function CtaBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="hr-card an-rv px-6 py-12 text-center md:px-10 md:py-16">
      {text(c, "eyebrow") && <div className="text-sm font-extrabold uppercase tracking-[.08em]" style={{ color: "var(--hr-acc2)" }}>{text(c, "eyebrow")}</div>}
      <div className="hr-h mx-auto mt-3 max-w-[760px] text-[clamp(28px,4.4vw,44px)] !leading-[1.15]">{text(c, "title", "Your seat is waiting this Sunday.")}</div>
      {text(c, "text") && <p className="mx-auto mb-0 mt-4 max-w-[560px] text-lg leading-[1.6]" style={muted}>{text(c, "text")}</p>}
      {text(c, "buttonLabel") && (
        <div className="mt-8">
          <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Plan your visit" fallbackHref={pageHref(site, "visit", "#visit")} className="hr-btn" filled={fill} arrow={false} />
        </div>
      )}
    </div>
  );
}

/** The church's social links as round-ended buttons. */
export function SocialLinks({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="an-rv text-center">
      <h2 className="hr-h m-0 text-[clamp(30px,4.4vw,40px)]">{text(c, "title", "Follow along")}</h2>
      {text(c, "intro") && <p className="mx-auto mb-0 mt-2 max-w-[520px] text-base md:text-[17px]" style={muted}>{text(c, "intro")}</p>}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {site.social.length === 0 && <span className="text-sm" style={muted}>Add your social links in your website settings and they show here.</span>}
        {site.social.map((s) => (
          <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className="hr-btn">{label(s.platform)}</a>
        ))}
      </div>
    </div>
  );
}

function Bottom({ ft }: { ft: ReturnType<typeof footerOf> }) {
  return (
    <>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap flex flex-wrap justify-between gap-2 pb-8 pt-4 text-[13px]" style={muted}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
    </>
  );
}

/** The other footers: centred and quiet, and a big name with columns. */
export function FooterAlt({ site, layout }: { site: PublishedSite; layout: "centered" | "big" }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email, address, hours } = site.contact;
  const info = [address, hours].filter(Boolean).join(" · ");

  if (layout === "centered") {
    return (
      <footer className="mt-[64px] border-t md:mt-[96px]" style={{ ...lineBorder, background: "var(--an-card2)", ...ft.style }}>
        <div className="an-wrap flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex justify-center text-[19px] font-extrabold"><SiteMark site={site} /></span>
          {ft.tagline && <p className="m-0 max-w-[420px] text-sm leading-[1.7]" style={muted}>{ft.tagline}</p>}
          {info && ft.showContact && <p className="m-0 text-sm" style={muted}>{info}</p>}
          {ft.showMenu && (
            <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
              {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
            </nav>
          )}
          {ft.showSocial && site.social.length > 0 && (
            <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm" style={muted}>
              {site.social.map((s) => <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className="no-underline">{label(s.platform)}</a>)}
            </div>
          )}
        </div>
        <div className="flex flex-col items-center"><Bottom ft={ft} /></div>
      </footer>
    );
  }

  return (
    <footer className="mt-[64px] border-t md:mt-[96px]" style={{ ...lineBorder, background: "var(--an-card2)", ...ft.style }}>
      <div className="an-wrap pt-12">
        <div className="hr-h max-w-[900px] text-[clamp(38px,8vw,84px)] !leading-[1]">{site.title}</div>
        {ft.tagline && <p className="mb-0 mt-4 max-w-[480px] text-base leading-[1.7]" style={muted}>{ft.tagline}</p>}
      </div>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-8 py-10 md:grid-cols-3">
        {ft.showMenu && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className="text-sm font-extrabold" style={{ color: "var(--an-tx)" }}>Explore</strong>
            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          </div>
        )}
        {ft.showSocial && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className="text-sm font-extrabold" style={{ color: "var(--an-tx)" }}>Follow</strong>
            {site.social.length === 0 && <span>—</span>}
            {site.social.map((s) => <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className="no-underline">{label(s.platform)}</a>)}
          </div>
        )}
        {ft.showContact && (
          <div className="col-span-2 flex flex-col gap-2.5 text-sm md:col-span-1" style={muted}>
            <strong className="text-sm font-extrabold" style={{ color: "var(--an-tx)" }}>Contact</strong>
            {info && <span>{info}</span>}
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
            {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          </div>
        )}
      </div>
      <Bottom ft={ft} />
    </footer>
  );
}
