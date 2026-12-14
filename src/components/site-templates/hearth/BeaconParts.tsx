import type { CSSProperties } from "react";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { headerContent, isOn, pageHref, safeUrl, text, youtubeThumb } from "../anchor/helpers";
import { Words } from "./Words";
import { PlayVideo } from "../shared/PlayVideo";
import { SiteButton } from "../shared/btn";
import { BeaconNotice } from "./BeaconClient";
import type { Message } from "./Messages";
import { ShareButton, Spotlight } from "./Share";
import { slugsOf } from "./slugs";

const muted = { color: "var(--an-mu)" } as const;
const white: CSSProperties = { background: "#FFFFFF", color: "#0D0C1D", borderColor: "#FFFFFF" };
const accent: CSSProperties = { background: "var(--hr-acc)", color: "var(--hr-onacc)", borderColor: "var(--hr-acc)" };

function Cover({ src, label, className }: { src: unknown; label: string; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={cn("hr-pic", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
    </div>
  );
}

/** Beacon's welcome: a dark, full-width band with big words, two buttons and a notice card a visitor can close. The header floats on top of it. */
export function BeaconHero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  const bg = safeUrl(photos[0] ?? c.photo);
  const note = text(headerContent(site), "announcement").trim() || text(c, "announcement").trim();
  const noteLink = text(c, "announcementLabel").trim();
  const cc = { ...c, primaryLabel: text(c, "primaryLabel").trim() || "I’m new", secondaryLabel: text(c, "secondaryLabel").trim() || "Watch" };
  const btn = "hr-btn !min-h-[48px] !px-6";

  return (
    <section id="top" className="bc-hero">
      {bg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bg} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: bg ? "linear-gradient(rgba(13,12,29,.55), rgba(13,12,29,.78))" : "transparent" }} />
      <div className="an-wrap relative z-[2] flex w-full flex-col justify-between gap-10 pb-8 pt-4 md:pb-12">
        <div className="max-w-[640px] pt-6 md:pt-16">
          <h1 className="hr-h m-0 text-[clamp(38px,6.4vw,64px)] !leading-[1.04]" style={{ color: "#fff" }}>{text(c, "headlineStart", "A house of hope") && <Words c={c} k="headlineStart" fallback="A house of hope" />}{text(c, "headlineStart", "A house of hope") && text(c, "headlineEnd", "and welcome") ? " " : ""}{text(c, "headlineEnd", "and welcome") && <Words c={c} k="headlineEnd" fallback="and welcome" />}</h1>
          {text(c, "intro") && <p className="mb-0 mt-4 max-w-[480px] text-lg leading-[1.6]" style={{ color: "rgba(255,255,255,.82)" }}><Words c={c} k="intro" /></p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <SiteButton site={site} c={cc} labelKey="primaryLabel" fallbackLabel="I’m new" fallbackHref={pageHref(site, "visit", "#visit")} className={btn} filled={accent} arrow={false} />
            <SiteButton site={site} c={cc} labelKey="secondaryLabel" fallbackLabel="Watch" fallbackHref={pageHref(site, "messages", "#watch")} className={btn} filled={white} arrow={false} />
          </div>
        </div>
        {note && (
          <div className="flex justify-end">
            <BeaconNotice title={text(c, "eyebrow", "Join us this weekend.")}>
              {note}
              {noteLink && <> <SiteButton site={site} c={c} labelKey="announcementLabel" fallbackLabel="" fallbackHref={pageHref(site, "visit", "#visit")} defaultLook="plain" className="!inline !p-0 !text-white" arrow={false} /></>}
            </BeaconNotice>
          </div>
        )}
      </div>
    </section>
  );
}

/** Our mission: very large words sliding across the page, then the statement in bold beside a tall photo. */
export function MissionMarquee({ c, site, moving }: { c: Record<string, unknown>; site: PublishedSite; moving: boolean }) {
  const word = text(c, "eyebrow", "Our mission");
  const statement = text(c, "title", text(c, "text"));
  const more = text(c, "text") && text(c, "title") ? text(c, "text") : "";
  const dark: CSSProperties = { background: "var(--an-tx)", color: "var(--an-bg)", borderColor: "var(--an-tx)" };

  return (
    <div className={cn("bc-mission", !moving && "bc-still")}>
      <div className="bc-mq" aria-hidden="true">
        <div className="bc-ring" />
        <div className="bc-track">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i}>{word}</span>)}</div>
      </div>
      <h2 className="sr-only">{word}</h2>
      <div className="an-wrap relative grid items-center gap-8 pt-2 md:grid-cols-[1.25fr_1fr] md:gap-16">
        <div className="an-rv">
          <p className="hr-h m-0 text-[clamp(21px,2.7vw,28px)] !leading-[1.35]">{statement}</p>
          {more && <p className="mb-0 mt-4 text-base leading-[1.7]" style={muted}>{more}</p>}
          {text(c, "buttonLabel") && <div className="mt-7"><SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Our leadership" fallbackHref={pageHref(site, "about", "#team")} className="hr-btn" filled={dark} arrow={false} /></div>}
        </div>
        <Cover src={c.photo} label="your church" className="an-rv h-[320px] w-full md:ml-auto md:h-[440px] md:w-[78%]" />
      </div>
    </div>
  );
}

/** The latest message in one large photo card, with a tag, its title and two buttons. */
export function LatestSermon({ list, c, site }: { list: Message[]; c: Record<string, unknown>; site: PublishedSite }) {
  const m = list[0];
  if (!m) return null;
  const slug = slugsOf(list.map((x) => x.title), "message")[0];
  const bg = safeUrl(c.photo) ?? safeUrl(m.photo) ?? youtubeThumb(m.videoUrl, "max");
  const video = safeUrl(m.videoUrl);
  const audio = safeUrl(m.audioUrl);
  const all = pageHref(site, "messages", "#watch");
  const label = video ? "Watch sermon" : audio ? "Listen to sermon" : "Watch sermon";
  const btn = "hr-btn !min-h-[48px] !px-6";

  return (
    <div id={`msg-${slug}`} className="bc-sermon hr-pic relative an-rv" style={{ color: "#fff" }}>
      <Spotlight param="message" prefix="msg" slugs={[slug]} />
      {bg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bg} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      )}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(13,12,29,.1) 20%, rgba(13,12,29,.82))" }} />
      <div className="relative z-[2] w-full p-6 md:p-10">
        <span className="bc-pill">Latest sermon</span>
        <h3 className="hr-h mb-0 mt-3 text-[clamp(28px,4.6vw,44px)] !leading-[1.08]" style={{ color: "#fff" }}>{m.title}</h3>
        {[m.speaker, m.date].filter(Boolean).length > 0 && <p className="mb-0 mt-2 text-[15px]" style={{ color: "rgba(255,255,255,.82)" }}>{[m.speaker, m.date].filter(Boolean).join("  ·  ")}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {video ? (
            <PlayVideo url={video} title={`Play ${m.title ?? "sermon"}`} className={btn} style={{ ...accent, fontWeight: 700 }}>{label}</PlayVideo>
          ) : (
            <a href={all} className={btn} style={{ ...accent, fontWeight: 700 }}>{label}</a>
          )}
          <a href={all} className={btn} style={{ ...white, fontWeight: 700 }}>All sermons</a>
          <ShareButton param="message" prefix="msg" slug={slug} title={m.title ?? "this sermon"} className={btn} style={{ ...white, fontWeight: 700 }} />
        </div>
      </div>
    </div>
  );
}

/** Ministries as two-by-two photo tiles with the name in the middle. */
export function MinistryNames({ teams, visit }: { teams: { name?: string; photo?: string }[]; visit: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
      {teams.map((g, i) => (
        <a key={i} href={visit} className="bc-tile an-rv" aria-label={g.name}>
          <span className="absolute inset-0 block"><Cover src={g.photo} label={g.name ?? "team"} className="!h-full !w-full !rounded-none" /></span>
          <span aria-hidden="true" className="absolute inset-0" style={{ background: "rgba(13,12,29,.5)" }} />
          <span className="relative z-[1]"><Words c={g} k="name" /></span>
        </a>
      ))}
    </div>
  );
}

export { isOn };
