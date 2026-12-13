import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { isOn, items, pageHref, safeUrl, text, youtubeThumb } from "../anchor/helpers";
import { Words } from "./Words";
import { PlayVideo } from "../shared/PlayVideo";
import { SiteButton } from "../shared/btn";
import type { Message } from "./Messages";

const white = { background: "#FFFFFF", color: "#17191C", borderColor: "#FFFFFF" } as const;

/**
 * Lumen's welcome: the latest message in one big rounded photo, with its title, speaker and date and two buttons.
 * The message comes from the site's own messages. With none yet, the welcome's own words show instead.
 */
export function LumenHero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const all = site.pages.flatMap((p) => p.sections);
  const msg = items<Message>(all.find((s) => s.type === "sermons")?.content ?? {})[0];
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  const bg = safeUrl(photos[0] ?? c.photo) ?? safeUrl(msg?.photo) ?? youtubeThumb(msg?.videoUrl, "max");
  const video = safeUrl(msg?.videoUrl);
  const audio = safeUrl(msg?.audioUrl);
  const watchHref = pageHref(site, "messages", "#watch");
  const title = msg?.title ?? text(c, "headlineStart", "Welcome home");
  const meta = msg ? [msg.speaker, msg.date, msg.length].filter(Boolean).join("  ·  ") : text(c, "intro");
  const label = text(c, "primaryLabel").trim() || (video ? "Watch now" : audio ? "Listen now" : msg ? "Watch now" : "Plan your visit");
  // A button left empty takes its usual words.
  const cc = { ...c, primaryLabel: label, secondaryLabel: text(c, "secondaryLabel").trim() || "More sermons" };
  const btn = "hr-btn !min-h-[48px] !px-7";
  const moving = isOn(section, "animations");

  return (
    <section id="top" className="pt-1">
      <div className="an-wrap">
        <div className={`lu-hero hr-pic relative flex items-end ${moving ? "lu-hero-in" : ""}`} style={{ color: "#fff" }}>
          {bg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bg} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div aria-hidden="true" className="absolute inset-0" style={{ background: bg ? "linear-gradient(180deg, rgba(8,9,12,.05) 25%, rgba(8,9,12,.78) 100%)" : "linear-gradient(180deg, rgba(20,22,26,.2), rgba(20,22,26,.85))" }} />
          <div className="relative z-[2] w-full p-6 md:p-10">
            <h1 className="hr-h m-0 max-w-[820px] text-[clamp(34px,6.2vw,58px)] !leading-[1.04]" style={{ color: "#fff" }}>{msg ? title : <Words c={c} k="headlineStart" fallback="Welcome home" />}</h1>
            {meta && <p className="mb-0 mt-3 text-[15px] md:text-base" style={{ color: "rgba(255,255,255,.86)" }}>{meta}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              {video ? (
                <PlayVideo url={video} title={`Play ${title}`} className={btn} style={{ ...white, fontWeight: 700 }}>{label}</PlayVideo>
              ) : (
                <SiteButton site={site} c={cc} labelKey="primaryLabel" fallbackLabel={label} fallbackHref={audio || !msg ? (msg ? watchHref : pageHref(site, "visit", "#visit")) : watchHref} className={btn} filled={white} arrow={false} />
              )}
              <SiteButton site={site} c={cc} labelKey="secondaryLabel" fallbackLabel="More sermons" fallbackHref={watchHref} defaultLook="outline" className={btn} outline={{ borderColor: "rgba(255,255,255,.7)", color: "#FFFFFF" }} arrow={false} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
