import type { ReactNode } from "react";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { isOn, items, pageHref, safeUrl, text } from "../anchor/helpers";
import { SiteButton } from "./btn";
import { HomeCards, HomeFinder, MoveInCost, ViewingPicker } from "./HomesClient";
import { areasOf, homesIn, homesOf, isGone, isHint, photoOf, totalLabel, totalOf } from "./home-rows";
import "./gr.css";
import "./homes.css";

/**
 * The house agent's sections: openings, homes with their move-in cost, viewing times, areas, the agent and landlords.
 * Haven made them; every design can use them, in its own colours and heading lettering. Returns undefined for any
 * other look, so the usual drawing takes over.
 */

type Wrap = (children: ReactNode, id?: string) => ReactNode;
export const HOME_LOOKS: Record<string, string[]> = { hero: ["finder", "onehome", "agent"], listings: ["homes", "movein"], booking: ["viewing"], services: ["areas"], about: ["agent"], cta: ["landlord"] };
export const isHomeLook = (section: PublishedSection): boolean => HOME_LOOKS[section.type]?.includes(section.variant) ?? false;

const telOf = (site: PublishedSite) => (site.contact.phone ? `tel:${site.contact.phone.replace(/[^\d+]/g, "")}` : pageHref(site, "contact", "#contact"));

function Head({ title, intro, link }: { title: string; intro?: string; link?: ReactNode }) {
  return (
    <div className="hm-head an-rv">
      <div>
        <h2 className="an-big">{title}</h2>
        {intro && <p>{intro}</p>}
      </div>
      {link}
    </div>
  );
}

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const photo = safeUrl(c.photo) ?? "";
  const headline = text(c, "headline").trim() || [text(c, "headlineStart"), text(c, "headlineEnd")].join(" ").trim() || text(c, "title").trim() || site.title;
  const intro = text(c, "intro");
  const homesPage = pageHref(site, "homes", "#homes");

  if (section.variant === "finder") {
    return (
      <section id="top" className="hm hm-finderhero">
        <h1 className="an-big">{headline}</h1>
        {intro && <p>{intro}</p>}
        <div className="hm-stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" /> : <span>A wide photo of a house you let</span>}
        </div>
        <HomeFinder action={homesPage} areas={areasOf(site)} />
      </section>
    );
  }

  if (section.variant === "onehome") {
    const home = homesOf(site).find((h) => !isGone(h));
    const picture = photo || photoOf(home);
    return (
      <section id="top" className="hm hm-one">
        <div className="hm-onephoto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture ? <img src={picture} alt="" /> : <span>A photo of your newest home</span>}
        </div>
        <div className="hm-onecard">
          {text(c, "eyebrow") && <span className="hm-label hm-act">{[text(c, "eyebrow"), home && !isHint(home.place) ? home.place : ""].filter(Boolean).join(" · ")}</span>}
          <h1 className="an-big">{home?.name || headline}</h1>
          {home ? (
            <>
              <strong className="an-big hm-onesum">{totalOf(home).words}</strong>
              <p>{totalLabel(home)}.{home.price ? ` The price is ${home.price}.` : ""}</p>
            </>
          ) : (
            intro && <p>{intro}</p>
          )}
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Book a viewing" fallbackHref={pageHref(site, "book", "#viewing")} className="hm-btn" filled={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} />
        </div>
      </section>
    );
  }

  const still = !isOn(section, "animations");
  return (
    <section id="top" className="hm">
      <div className={`hm-agent${still ? " still" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="" /> : <span>Your photo, a wide one is best</span>}
        <div className="hm-shade">
          <h1 className="an-big">{headline}</h1>
          {intro && <p>{intro}</p>}
          <div className="hm-row">
            <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="See homes" fallbackHref={homesPage} className="hm-btn" filled={{ background: "#fff", color: "#111" }} />
            <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Call us" fallbackHref={telOf(site)} defaultLook="outline" arrow={false} className="hm-btn" outline={{ borderColor: "rgba(255,255,255,.7)", color: "#fff" }} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function homeLook(section: PublishedSection, site: PublishedSite, wrap: Wrap): ReactNode | undefined {
  if (!isHomeLook(section)) return undefined;
  const { type, variant, content: c } = section;
  const preview = Boolean(site.basePath);
  const box: Wrap = (children, id) => wrap(<div className="hm">{children}</div>, id);
  const hint = (title: string, words: string, id?: string) => (preview ? box(<><Head title={title} /><div className="hm-hint">{words}</div></>, id) : null);

  if (type === "hero") return wrap(<Hero section={section} site={site} />);

  if (type === "listings" && variant === "homes") {
    const homes = homesIn(c);
    const title = text(c, "title", "Homes to rent");
    if (homes.length === 0) return hint(title, "Add a home with its price and fees, and it shows here.", "homes");
    const all = pageHref(site, "homes", "");
    return box(
      <>
        <Head title={title} intro={text(c, "intro")} link={text(c, "buttonLabel") && all ? <a href={all} className="hm-more">{text(c, "buttonLabel")}</a> : undefined} />
        <HomeCards homes={homes} book={pageHref(site, "book", "#viewing")} />
      </>,
      "homes",
    );
  }

  if (type === "listings") {
    // Its own rows if it has them; otherwise the homes already written elsewhere on the website.
    const own = homesIn(c);
    const homes = (own.length ? own : homesOf(site)).filter((h) => !isGone(h));
    const title = text(c, "title", "What will you pay on day one?");
    if (homes.length === 0) return hint(title, "Add a home with its price and fees, and visitors can see each cost here.", "cost");
    return box(
      <div className="hm-split">
        <div>
          <Head title={title} intro={text(c, "intro")} />
        </div>
        <MoveInCost homes={homes} />
      </div>,
      "cost",
    );
  }

  if (type === "booking") {
    const steps = items<{ title?: string; text?: string }>(c).filter((s) => s.title);
    const times = text(c, "times", "10:00 am, 1:00 pm, 4:00 pm").split(",").map((t) => t.trim()).filter(Boolean);
    return box(
      <div className="hm-split hm-tint">
        <div>
          <Head title={text(c, "title", "See it before you pay.")} intro={text(c, "intro")} />
          <ol className="hm-steps">
            {steps.map((s, i) => (
              <li key={i} className="an-rv">
                <b aria-hidden="true">{i + 1}</b>
                <span>
                  <strong>{s.title}</strong>
                  {s.text}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <ViewingPicker site={site.name ?? ""} enabled={!preview} times={times.length ? times : ["10:00 am"]} buttonLabel={text(c, "buttonLabel", "Ask")} thanks={text(c, "thanks", "Thank you. We will call you to confirm the time.")} note={text(c, "note")} />
      </div>,
      "viewing",
    );
  }

  if (type === "services") {
    const rows = items<{ name?: string; text?: string; link?: string }>(c).filter((r) => r.name);
    const title = text(c, "title", "Where we work");
    if (rows.length === 0) return hint(title, "Add the areas you cover and they show here.", "areas");
    const homesPage = pageHref(site, "homes", "#homes");
    const toArea = (name: string) => {
      const [path, hash] = homesPage.split("#");
      return `${path}${path.includes("?") ? "&" : "?"}area=${encodeURIComponent(name)}${hash ? `#${hash}` : ""}`;
    };
    return box(
      <>
        <Head title={title} intro={text(c, "intro")} />
        <div className="hm-areas">
          {rows.map((r, i) => (
            <a key={i} href={r.link?.trim() || (isHint(r.name) ? homesPage : toArea(r.name ?? ""))} className="an-rv">
              <span>
                <strong className="an-big">{r.name}</strong>
                {r.text && <em>{r.text}</em>}
              </span>
              <i aria-hidden="true">→</i>
            </a>
          ))}
        </div>
      </>,
      "areas",
    );
  }

  if (type === "about") {
    const photo = safeUrl(c.photo);
    const quote = text(c, "quote").trim();
    return box(
      <div className="hm-about">
        <div className="hm-portrait an-rv">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" loading="lazy" /> : <span>Your photo</span>}
        </div>
        <div className="an-rv">
          <h2 className="an-big">{text(c, "title", "Meet your agent")}</h2>
          {text(c, "text") && <p>{text(c, "text")}</p>}
          {quote && (
            <blockquote>
              <p>{quote}</p>
              {text(c, "quoteBy") && <cite>{text(c, "quoteBy")}</cite>}
            </blockquote>
          )}
        </div>
      </div>,
      "about",
    );
  }

  const landlords = pageHref(site, "landlords", pageHref(site, "contact", "#contact"));
  return box(
    <div className="hm-band an-rv">
      <div>
        <h2 className="an-big">{text(c, "title", "Have a house to let or sell?")}</h2>
        {text(c, "text") && <p>{text(c, "text")}</p>}
      </div>
      <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="List your property" fallbackHref={landlords} className="hm-btn" filled={{ background: "#fff", color: "#111" }} />
    </div>,
    "landlords",
  );
}
