import type { PublishedSite } from "@/lib/server/sites";
import { pageHref, safeUrl, text } from "../anchor/helpers";
import { Words } from "./Words";
import { SiteButton } from "../shared/btn";

const muted = { color: "var(--an-mu)" } as const;

function Photo({ src, className }: { src: unknown; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={`hr-pic ${className ?? ""}`} role={url ? undefined : "img"} aria-label={url ? undefined : "Photo placeholder: your church"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
    </div>
  );
}

function More({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  if (!text(c, "buttonLabel")) return null;
  return <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Learn more" fallbackHref={pageHref(site, "about", "#about")} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />;
}

/** The other looks of the mission: words beside a photo, a big statement, and words over a photo. */
export function MissionLayout({ c, site, layout }: { c: Record<string, unknown>; site: PublishedSite; layout: string }) {
  const eyebrow = text(c, "eyebrow", "Our mission");
  const words = text(c, "title", text(c, "text"));
  const more = text(c, "text") && text(c, "title") ? text(c, "text") : "";

  if (layout === "split") {
    return (
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
        <Photo src={c.photo} className="an-rv h-[300px] rounded-[24px] md:h-[440px]" />
        <div className="an-rv">
          <div className="text-sm font-extrabold uppercase tracking-[.08em]" style={{ color: "var(--hr-acc2)" }}>{eyebrow}</div>
          <div className="hr-h mb-5 mt-3.5 text-[clamp(26px,3.6vw,36px)] !leading-[1.25]">{words}</div>
          {more && <p className="mb-6 mt-0 text-base leading-[1.7]" style={muted}>{more}</p>}
          <More c={c} site={site} />
        </div>
      </div>
    );
  }

  if (layout === "photoquote") {
    const url = safeUrl(c.photo);
    return (
      <div className="hr-onp an-rv relative flex min-h-[380px] items-end overflow-hidden rounded-[28px] md:min-h-[460px]" style={{ background: "var(--an-card2)" }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div aria-hidden="true" className="hr-pic absolute inset-0" />
        )}
        <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(8,9,12,.82) 0%, rgba(8,9,12,.30) 70%, rgba(8,9,12,.25) 100%)" }} />
        <div className="relative w-full p-7 md:p-12" style={{ color: "#f4f5f8" }}>
          <div className="text-[64px] font-extrabold leading-[.6]" aria-hidden="true" style={{ color: "var(--hr-acc)" }}>“</div>
          <div className="hr-h mt-4 max-w-[760px] text-[clamp(24px,3.6vw,36px)] !leading-[1.25]">{words}</div>
          {text(c, "byline") && <div className="mt-4 text-[15px]" style={{ color: "rgba(244,245,248,.8)" }}><Words c={c} k="byline" /></div>}
          {more && <p className="mb-0 mt-3 max-w-[620px] text-base leading-[1.65]" style={{ color: "rgba(244,245,248,.8)" }}>{more}</p>}
          {text(c, "buttonLabel") && <div className="mt-6"><More c={c} site={site} /></div>}
        </div>
      </div>
    );
  }

  return (
    <div className="an-rv border-y py-14 text-center md:py-20" style={{ borderColor: "var(--an-line)" }}>
      <div className="text-sm font-extrabold uppercase tracking-[.08em]" style={{ color: "var(--hr-acc2)" }}>{eyebrow}</div>
      <div className="hr-h mx-auto mt-5 max-w-[980px] text-[clamp(30px,5.2vw,56px)] !leading-[1.15]">{words}</div>
      {more && <p className="mx-auto mb-0 mt-6 max-w-[620px] text-base leading-[1.65]" style={muted}>{more}</p>}
      {text(c, "buttonLabel") && <div className="mt-8"><More c={c} site={site} /></div>}
    </div>
  );
}
