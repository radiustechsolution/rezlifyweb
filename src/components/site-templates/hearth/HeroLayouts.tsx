import type { CSSProperties } from "react";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { isOn, pageHref, safeUrl, text } from "../anchor/helpers";
import { Words, WordsWith } from "./Words";
import { HeroSlides } from "../shared/HeroSlides";
import { SiteButton } from "../shared/btn";

/** The other looks of Hearth's welcome: words centred over one photo, a sliding photo behind the words, and big words over a strip of photos. */

const fill = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;

function photosOf(c: Record<string, unknown>): unknown[] {
  return Array.isArray(c.photos) && c.photos.length > 0 ? (c.photos as unknown[]) : c.photo ? [c.photo] : [];
}

function Headline({ c, light }: { c: Record<string, unknown>; light?: boolean }) {
  const end = text(c, "headlineEnd", "Stay and belong.").trim().split(/\s+/);
  const lastWord = end.length > 1 ? end.pop() : null;
  const firstWord = end.length > 1 ? end.shift() : null;
  const start = <Words c={c} k="headlineStart" fallback="Come as you are." />;
  if (light) return <>{start} <WordsWith c={c} k="headlineEnd">{firstWord ? `${firstWord} ` : ""}{end.join(" ")}{lastWord ? ` ${lastWord}` : ""}</WordsWith></>;
  const accent = "var(--hr-acc)";
  const accent2 = "var(--hr-acc2)";
  return (
    <>
      {start}{" "}
      <WordsWith c={c} k="headlineEnd">
        {firstWord && <span style={{ color: accent }}>{firstWord} </span>}
        {end.join(" ")}
        {lastWord && <> <span style={{ color: accent2 }}>{lastWord}</span></>}
      </WordsWith>
    </>
  );
}

function Buttons({ c, site, center }: { c: Record<string, unknown>; site: PublishedSite; center?: boolean }) {
  return (
    <div className={cn("mt-8 flex flex-wrap gap-3", center && "justify-center")}>
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={pageHref(site, "visit", "#visit")} className="hr-btn" filled={fill} arrow={false} />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch a message" fallbackHref={pageHref(site, "messages", "#watch")} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />
    </div>
  );
}

const shade = "linear-gradient(180deg, rgba(8,9,12,.50) 0%, rgba(8,9,12,.72) 100%)";

/** Words in the middle of one big photo. */
export function HeroOver({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const url = safeUrl(photosOf(c)[0]);
  return (
    <section id="top" className="hr-onp relative flex min-h-[500px] items-center overflow-hidden md:min-h-[620px]" style={{ background: "var(--an-card2)" }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div aria-hidden="true" className="hr-pic absolute inset-0" />
      )}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: shade }} />
      <div className="an-wrap relative w-full py-16 text-center md:py-24" style={{ color: "#f4f5f8" }}>
        <h1 className="hr-h mx-auto my-0 max-w-[820px] text-[clamp(38px,7vw,68px)] !leading-[1.05]"><Headline c={c} light /></h1>
        {text(c, "intro") && <p className="mx-auto mb-0 mt-5 max-w-[560px] text-lg leading-[1.6]" style={{ color: "rgba(244,245,248,.82)" }}><Words c={c} k="intro" /></p>}
        <Buttons c={c} site={site} center />
      </div>
    </section>
  );
}

/** Photos that slide behind the words, kept to the left. */
export function HeroSlideshow({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  return (
    <section id="top" className="hr-onp relative flex min-h-[500px] items-end overflow-hidden md:min-h-[620px]" style={{ background: "var(--an-card2)" }}>
      <HeroSlides photos={photosOf(c)} slides={isOn(section, "slides")} className="absolute inset-0 size-full overflow-hidden" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "linear-gradient(0deg, rgba(8,9,12,.78) 0%, rgba(8,9,12,.18) 62%, rgba(8,9,12,.30) 100%)" }} />
      <div className="an-wrap relative z-[2] w-full pb-14 pt-24 md:pb-20" style={{ color: "#f4f5f8" }}>
        <h1 className="hr-h m-0 max-w-[640px] text-[clamp(38px,6.4vw,62px)] !leading-[1.05]"><Headline c={c} light /></h1>
        {text(c, "intro") && <p className="mb-0 mt-5 max-w-[500px] text-lg leading-[1.6]" style={{ color: "rgba(244,245,248,.84)" }}><Words c={c} k="intro" /></p>}
        <Buttons c={c} site={site} />
      </div>
    </section>
  );
}

/** Big words with a row of photos under them. */
export function HeroStrip({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const shown = photosOf(c).slice(0, 4);
  const count = Math.max(shown.length, 4);
  return (
    <section id="top" className="relative overflow-hidden">
      <div aria-hidden="true" className="hr-glow" style={{ left: "50%", top: -140, width: 760, height: 520, marginLeft: -380, background: "radial-gradient(circle, var(--hr-acc) 0%, transparent 68%)", opacity: "var(--hr-glow)" } as CSSProperties} />
      <div aria-hidden="true" className="hr-specks" />
      <div className="an-wrap relative pb-14 pt-10 md:pb-20 md:pt-16">
        <h1 className="hr-h m-0 max-w-[1000px] text-[clamp(44px,9vw,104px)] !leading-[1]"><Headline c={c} /></h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          {text(c, "intro") ? <p className="m-0 max-w-[480px] text-lg leading-[1.6]" style={muted}><Words c={c} k="intro" /></p> : <span />}
          <Buttons c={c} site={site} />
        </div>
        <div className="mt-10 grid gap-3 md:mt-14 md:gap-4" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
          {Array.from({ length: count }).map((_, i) => {
            const url = safeUrl(shown[i]);
            return (
              <div key={i} className={cn("hr-pic h-[130px] rounded-[16px] md:h-[300px] md:rounded-[22px]", i % 2 === 1 && "md:mt-10")} role={url ? undefined : "img"} aria-label={url ? undefined : "Photo placeholder: your church"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
