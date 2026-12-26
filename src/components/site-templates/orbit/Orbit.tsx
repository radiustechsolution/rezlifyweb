import type { CSSProperties, ReactNode } from "react";
import { SignupSection } from "../shared/SignupSection";
import { anySection, isNewLook } from "../shared/AnySection";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./orbit.css";
import { headerContent, isOn, items, linkFor, pageHref, safeUrl, slugHref, text } from "../anchor/helpers";
import { SiteButton } from "../shared/btn";
import { ext, navFor } from "../shared/navFor";
import { navLook } from "../hearth/navLook";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import { SignupForm } from "../hearth/SignupForm";
import { BookingForm } from "../studio/BookingForm";
import { SiteMark } from "../shared/SiteMark";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import { MapBox } from "../shared/MapBox";
import { Faq, Gallery, Menu, Pricing, Reviews, Stats, Steps, Team } from "../shared/blocks";
import { orbitVars } from "./theme";
import { Drift, Fill, Reveal, Shot, Slides } from "./motion";
import { ContactCard } from "./ContactCard";
import { heroPhotos, Heroes } from "./Heroes";
import { NavDropdown } from "../hearth/NavDropdown";
import { automaticLinks, type NavLinkView } from "../hearth/navItems";

type Content = Record<string, unknown>;

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const lineButton = { borderColor: "var(--an-line)" } as const;

const contactHref = (site: PublishedSite) => pageHref(site, "contact", "#contact");
const workHref = (site: PublishedSite) => pageHref(site, "what-we-do", contactHref(site));
const away = (href: string) => (/^https?:\/\//i.test(href) ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {});

/** Orbit: a calm, photo-led website for companies and tech businesses. Draws one page of a published site. */
export function Orbit({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root or-root", still && "an-still", site.mode === "dark" && "or-night")} style={orbitVars(site) as CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <Header site={site} page={page} />
        <main>
          {lookup ? (
            <div className="or-w py-14"><OrderLookup site={site.name} enabled={!site.basePath} /></div>
          ) : product ? (
            <div className="or-w py-10"><ProductPage site={site} product={product} /></div>
          ) : (
            page.sections.map((section, i) => (
              <Section key={section.id} section={section} next={page.sections[i + 1]} site={site} first={i === 0} still={still} />
            ))
          )}
        </main>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* ---------------------------------- header --------------------------------- */

/** The links across the top: plain words, or a drop-down where there are pages under one. */
function MenuLinks({ links, label }: { links: NavLinkView[]; label: string }) {
  return (
    <nav aria-label={label} className="or-nav">
      {links.map((p) =>
        p.children.length > 0 ? (
          <NavDropdown key={p.key} title={p.label} href={p.href} current={p.current} active={p.active} external={p.external} items={p.children.map((k) => ({ key: k.key, href: k.href, title: k.label, current: k.current, external: k.external }))} />
        ) : (
          <a key={p.key} href={p.href} {...ext(p)} aria-current={p.current ? "page" : undefined}>
            {p.label}
          </a>
        ),
      )}
    </nav>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu && p.key !== "home"));
  // The owner's own menu, or one made from the pages, with pages put under another shown as a drop-down.
  const tree = nav.buttons ? nav.tree : automaticLinks(site, page).filter((l) => l.key !== "home");
  const phone: MobileStyle = site.nav?.mobile ?? "dropdown";
  const look = navLook(site.nav);
  const chosen = site.nav?.layout ?? "classic";
  // See-through only where the page starts with sliding photos to sit on.
  const first = page.sections[0];
  const over = first?.type === "hero" && !first.variant.startsWith("or-") && (chosen === "floating" || site.nav?.bg === "clear");
  const button = (c: Content, key: string, label: string) => (
    <SiteButton key={key} site={site} c={c} labelKey={label} fallbackLabel="Contact us" fallbackHref={contactHref(site)} arrow={false} className="hr-btn or-btn" filled={accentBg} outline={lineButton} />
  );
  const buttons = nav.buttons ? <>{nav.buttons.map((b) => button(b.c, b.key, "label"))}</> : button(headerContent(site), "own", "headerLabel");

  // A long menu puts the rest under More. The split and pill styles have less room, so they do it sooner.
  const room = chosen === "split" || chosen === "pill" ? 5 : 6;
  const long = tree.length > room;
  const shown = long ? tree.slice(0, room - 1) : tree;
  const rest = long ? tree.slice(room - 1).flatMap((l) => [l, ...l.children]) : [];
  const more = rest.length > 0 && (
    <details>
      <summary>More ▾</summary>
      <div className="or-drop">
        {rest.map((p) => (
          <a key={p.key} href={p.href} {...ext(p)} aria-current={p.current ? "page" : undefined}>
            {p.label}
          </a>
        ))}
      </div>
    </details>
  );

  const logo = (
    <a href={slugHref(site, "")} className="or-logo">
      {site.logoPath ? <SiteMark site={site} height="h-8 md:h-10" /> : site.title}
    </a>
  );
  const actions = (
    <div className="flex items-center justify-end gap-2">
      {(site.products?.length ?? 0) > 0 && <BasketButton />}
      <span className={phone !== "strip" && phone !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
      <MobileMenu style={phone} links={tree} buttons={buttons} />
    </div>
  );
  const all = (links: NavLinkView[], last: boolean) => (
    <div className="contents">
      <MenuLinks links={links} label="Pages" />
      {last && more ? <div className="or-nav">{more}</div> : null}
    </div>
  );

  // On a phone, the "scroll strip" style shows the links in a row under the logo.
  const strip = phone === "strip" && tree.length > 0 && (
    <nav aria-label="Pages" className="or-w or-strip">
      {nav.mobile.map((p) => (
        <a key={p.key} href={p.href} {...ext(p)} aria-current={p.current ? "page" : undefined}>
          {p.label}
        </a>
      ))}
    </nav>
  );
  const bar = (children: ReactNode) => (
    <div className={cn("or-bar hr-bar nv-d", chosen === "pill" ? "nv-pillbar" : "nv-flat", over && "or-over", look.className)} {...look.attrs} style={look.style}>
      {children}
      {strip}
    </div>
  );

  if (chosen === "centered") {
    return bar(
      <header className="or-w or-head or-l-centered">
        {logo}
        <div className="or-under">
          {all(shown, true)}
          {actions}
        </div>
      </header>,
    );
  }

  if (chosen === "split") {
    const half = Math.ceil(shown.length / 2);
    return bar(
      <header className="or-w or-head or-l-split">
        <MenuLinks links={shown.slice(0, half)} label="Pages" />
        {logo}
        <div className="or-end">
          <MenuLinks links={shown.slice(half)} label="More pages" />
          {more ? <div className="or-nav">{more}</div> : null}
          {actions}
        </div>
      </header>,
    );
  }

  const row = (
    <>
      {logo}
      <nav aria-label="Pages" className="or-nav">
        {shown.map((p) =>
          p.children.length > 0 ? (
            <NavDropdown key={p.key} title={p.label} href={p.href} current={p.current} active={p.active} external={p.external} items={p.children.map((k) => ({ key: k.key, href: k.href, title: k.label, current: k.current, external: k.external }))} />
          ) : (
            <a key={p.key} href={p.href} {...ext(p)} aria-current={p.current ? "page" : undefined}>
              {p.label}
            </a>
          ),
        )}
        {more}
      </nav>
      {actions}
    </>
  );

  if (chosen === "pill") {
    return bar(
      <div className="or-w">
        <header className="or-head or-l-pill nv-pill">{row}</header>
      </div>,
    );
  }

  return bar(<header className="or-w or-head">{row}</header>);
}

/* --------------------------------- sections -------------------------------- */

function Section({ section, next, site, first, still }: { section: PublishedSection; next?: PublishedSection; site: PublishedSite; first: boolean; still: boolean }): ReactNode {
  const c = section.content;
  const mark = { "data-rz-section": section.id };

  /** A section inside the page column, with room above and below. */
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} {...mark} className={cn("or-sec", first && "!pt-14")}>
      <div className="or-w">
        <SectionBand c={c} type={section.type}>{children}</SectionBand>
      </div>
    </section>
  );

  const heroBoxed = section.variant.startsWith("or-") ? c.width === "boxed" : c.width !== "edge";

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;

  switch (isNewLook(section, site.templateKey) ? "shared" : section.type) {
    case "hero":
      return (
        <section {...mark} className={cn(heroBoxed && "or-boxed")}>
          <Hero look={section.variant} c={c} site={site} moving={isOn(section, "slides")} still={still} />
        </section>
      );

    case "services":
      return (
        <section {...mark} id="work" className="or-sec">
          <div className="or-w">
            {section.variant === "showcase" ? <Showcase c={c} site={site} still={still} /> : <TitledCards c={c} site={site} still={still} />}
          </div>
        </section>
      );

    case "logos":
      return (
        <section {...mark} className="or-logos">
          <div className="or-w">
            <div className="or-logos-in">
              {text(c, "title") && <p className="or-logos-title">{text(c, "title")}</p>}
              <Marks c={c} />
            </div>
          </div>
        </section>
      );

    case "about":
      if (section.variant === "feature") {
        return (
          <section {...mark} className="or-sec or-soft">
            <div className="or-w">
              <Feature c={c} site={site} still={still} />
            </div>
          </section>
        );
      }
      if (section.variant === "rows") return wrap(<Rows c={c} site={site} still={still} />);
      if (section.variant === "intro") {
        return (
          <section {...mark} className="or-intro">
            <div className="or-w">
              <Intro c={c} still={still} />
            </div>
          </section>
        );
      }
      if (section.variant === "screens") {
        return (
          <section {...mark}>
            <div className="or-w">
              <Screens c={c} site={site} still={still} />
            </div>
          </section>
        );
      }
      if (section.variant === "statement") return wrap(<Fill text={`${text(c, "before")}${text(c, "highlight")}${text(c, "after")}`} still={still} />);
      return wrap(<Story title={text(c, "title", "About us")} body={text(c, "text")} photo={safeUrl(c.photo)} still={still} />);

    case "text":
      if (section.variant === "lead") return wrap(<Lead body={text(c, "text")} still={still} />);
      return (
        // The big sentence sits close to the stories under it. Above anything else it keeps its own space.
        <section {...mark} className={cn("or-sec", !first && next?.type === "about" && next.variant === "rows" && "!pb-0")}>
          <div className="or-w">
            <Fill text={text(c, "text")} still={still} />
          </div>
        </section>
      );

    case "cta":
      return (
        <section {...mark} className={section.variant === "photo" ? undefined : "or-sec or-soft"}>
          {section.variant === "photo" ? <Band c={c} site={site} still={still} /> : <Talk c={c} site={site} still={still} />}
        </section>
      );

    case "stats":
      return wrap(<Stats c={c} variant={section.variant} />);

    case "pricing":
      return wrap(<Pricing c={c} variant={section.variant} bookHref={() => contactHref(site)} card="or-tile" />, "services");

    case "team":
      return wrap(<Team c={c} variant={section.variant} card="or-tile" />);

    case "steps":
      if (section.variant === "photos") return wrap(<Journey c={c} still={still} />, "how");
      return wrap(<Steps c={c} variant={section.variant} badge="rounded-[6px]" fallback="How we work" />, "how");

    case "reviews":
      return wrap(<Reviews c={c} variant={section.variant} fallback="What clients say" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="or-tile" label="our work" fallback="Our work" />);

    case "faq":
      if (section.variant === "lift") return wrap(<Questions c={c} still={still} />, "faq");
      return wrap(<Faq c={c} variant={section.variant} fallback="Frequently asked questions" />, "faq");

    case "menu":
      return wrap(<Menu c={c} variant={section.variant} card="or-tile" />);

    case "contact":
      if (section.variant === "card") {
        return (
          <section {...mark} id="contact" className="or-touch">
            <div className="or-w">
              <Touch c={c} site={site} first={first} still={still} />
            </div>
          </section>
        );
      }
      return wrap(
        <ContactBand c={c}>
          <ContactStyles c={c} site={site} variant={isContactStyle(section.variant) ? section.variant : "form"} />
        </ContactBand>,
        "contact",
      );

    case "map":
      return wrap(<MapBox address={site.contact.address} className="rounded-[6px]" height="clamp(240px, 42vw, 440px)" />);

    case "booking": {
      const services = text(c, "services").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
      return wrap(
        <div className="grid gap-8 md:grid-cols-2 md:gap-14">
          <div className="flex flex-col gap-4">
            <h2 className="or-h2">{text(c, "title", "Tell us about your project")}</h2>
            <p className="or-mu">{text(c, "intro", "Fill this in and we will get back to you.")}</p>
          </div>
          <BookingForm site={site.name} enabled={!site.basePath} services={services} buttonLabel={text(c, "buttonLabel", "Send")} thanks={text(c, "thanks", "Thank you! We will be in touch soon.")} />
        </div>,
        "book",
      );
    }

    default: {
      // The home page's first email signup is drawn in the footer.
      const home = site.pages.find((p) => p.key === "home") ?? site.pages[0];
      if (section.type === "signup" && home?.sections.find((s) => s.type === "signup" && !isNewLook(s, site.templateKey))?.id === section.id) return null;
      return anySection(section, site, (children, id) => (
        <section id={id} {...mark} className={cn("or-sec", first && "!pt-14")}>
          <div className="or-w">
            <SectionBand c={c} type={section.type}>{children}</SectionBand>
          </div>
        </section>
      ));
    }
  }
}

/* ----------------------------------- home ---------------------------------- */

function Hero({ look, c, site, moving, still }: { look: string; c: Content; site: PublishedSite; moving: boolean; still: boolean }) {
  const photos = heroPhotos(c);
  const names = items<{ label?: string }>(c).map((i) => (typeof i.label === "string" ? i.label : ""));
  // The words and buttons are the same in every look: white on the sliding photos, the page's own colour elsewhere.
  const words = (light: boolean) => {
    const outline = light ? { borderColor: "#fff", color: "#fff" } : { borderColor: "var(--an-tx)", color: "var(--an-tx)" };
    return (
      <>
        <h1 className="or-h1">{text(c, "headline", "We turn ideas into software people enjoy using")}</h1>
        {text(c, "intro") && <p>{text(c, "intro")}</p>}
        <div className="or-acts">
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Start a project" fallbackHref={contactHref(site)} arrow={false} className="or-btn" filled={accentBg} outline={outline} />
          <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="See what we do" fallbackHref={workHref(site)} defaultLook="outline" arrow={false} className="or-btn" filled={accentBg} outline={outline} />
        </div>
      </>
    );
  };

  if (look === "or-split" || look === "or-wide" || look === "or-row" || look === "or-wall") {
    return (
      <Heroes look={look} photos={photos} still={still}>
        {words(false)}
      </Heroes>
    );
  }

  return (
    <Slides photos={photos} names={names} moving={moving} still={still}>
      {words(true)}
    </Slides>
  );
}

type Card = { name?: string; title?: string; text?: string; photo?: string; link?: string };

function TitledCards({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  const cards = items<Card>(c);

  return (
    <>
      <Reveal still={still} className="or-mid">
        <h2 className="or-h2">{text(c, "title", "What we do")}</h2>
        {text(c, "intro") && <p className="or-mu">{text(c, "intro")}</p>}
      </Reveal>
      <div className={cn("or-trio", (cards.length === 2 || cards.length === 4) && "or-two")}>
        {cards.map((card, i) => {
          const href = card.link?.trim() ? linkFor(site, card.link) : workHref(site);
          return (
            <Reveal key={i} still={still} delay={(i % 3) * 0.12}>
              <a href={href} {...away(href)} className="or-card">
                <Drift src={safeUrl(card.photo)} label={card.name || "a photo for this card"} speed={-0.07} still={still} />
                <div className="or-on">
                  {card.name && <small>{card.name}</small>}
                  {card.title && <h3>{card.title}</h3>}
                  {card.text && <p>{card.text}</p>}
                </div>
              </a>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}

type Work = { name?: string; text?: string; photo?: string; shot?: string; link?: string };

/** Two pieces of work, one set lower than the other: a large photo, a second picture laid over it, then the name. */
function Showcase({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  return (
    <>
      <Reveal still={still} className="or-mid">
        <h2 className="or-h2">{text(c, "title", "Our work")}</h2>
        {text(c, "intro") && <p className="or-mu">{text(c, "intro")}</p>}
      </Reveal>
      <div className="or-pair">
        {items<Work>(c).map((work, i) => {
          const href = work.link?.trim() ? linkFor(site, work.link) : workHref(site);
          const photo = safeUrl(work.photo);
          const shot = safeUrl(work.shot);
          return (
            <Reveal key={i} still={still} delay={(i % 2) * 0.14}>
              <a href={href} {...away(href)} className="or-work">
                <Drift src={photo} label={work.name || "a photo of this work"} speed={-0.07} still={still} />
                {/* With a main photo and no second picture, the photo stands on its own. */}
                {(shot || !photo) && (
                  <span className={cn("or-inset", !shot && "an-ph")} role={shot ? undefined : "img"} aria-label={shot ? undefined : "Photo placeholder: a screenshot or close-up"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {shot && <img src={shot} alt="" loading="lazy" />}
                  </span>
                )}
                {work.name && <h3>{work.name}</h3>}
                {work.text && <p className="or-mu">{work.text}</p>}
              </a>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}

type Mark = { name?: string; photo?: string };

/** Logos of the people a business has worked with. An empty one says so, and never names anybody. */
function Marks({ c }: { c: Content }) {
  const marks = items<Mark>(c);
  if (marks.length === 0) return null;
  return (
    <ul className="or-marks">
      {marks.map((mark, i) => {
        const src = safeUrl(mark.photo);
        return (
          <li key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {src ? <img src={src} alt={mark.name ?? ""} loading="lazy" /> : <span>{mark.name || "Your logo"}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Feature({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  return (
    <>
      <Reveal still={still} className="or-mid">
        <h2 className="or-h2">{text(c, "title", "The team you can rely on")}</h2>
        {text(c, "intro") && <p className="or-mu">{text(c, "intro")}</p>}
      </Reveal>
      <Reveal still={still} className="or-feature">
        <div className="or-feature-t">
          <h3 className="or-h3">{text(c, "heading")}</h3>
          <p>{text(c, "text")}</p>
          <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="See what we do" fallbackHref={workHref(site)} defaultLook="plain" arrow={false} className="text-sm font-semibold" />
        </div>
        <Drift src={safeUrl(c.photo)} label="your team at work" speed={-0.1} still={still} />
      </Reveal>
    </>
  );
}

function Story({ title, body, pull, photo, link, label, flip, still }: { title: string; body: string; pull?: string; photo: string | null; link?: string; label?: string; flip?: boolean; still: boolean }) {
  return (
    <div className={cn("or-story", flip && "or-flip")}>
      <Reveal still={still}>
        <Drift src={photo} label={title} speed={-0.08} still={still} />
      </Reveal>
      <Reveal still={still} delay={0.12} className="or-story-t">
        <h3 className="or-h3">{title}</h3>
        {body && <p className="or-mu">{body}</p>}
        {label && link && <a href={link} {...away(link)} className="or-more">{label}</a>}
        {pull?.trim() && <p className="or-pull">{pull}</p>}
      </Reveal>
    </div>
  );
}

type Row = { title?: string; text?: string; pull?: string; photo?: string; label?: string; link?: string };

function Rows({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  return (
    <>
      {text(c, "title") && <h2 className="or-h2 !mb-12 text-center">{text(c, "title")}</h2>}
      {items<Row>(c).map((row, i) => (
        <Story key={i} title={row.title ?? ""} body={row.text ?? ""} pull={row.pull} photo={safeUrl(row.photo)} label={row.label} link={row.link?.trim() ? linkFor(site, row.link) : workHref(site)} flip={i % 2 === 1} still={still} />
      ))}
    </>
  );
}

function Intro({ c, still }: { c: Content; still: boolean }) {
  return (
    <>
      <Reveal still={still} className="or-mid">
        <h1 className="or-h1">{text(c, "title", "We build software made for your business")}</h1>
        {text(c, "intro") && <p className="or-mu">{text(c, "intro")}</p>}
      </Reveal>
      <Reveal still={still} className="or-widephoto">
        <Drift src={safeUrl(c.photo)} label="your work" speed={-0.1} still={still} />
      </Reveal>
    </>
  );
}

/** A few large paragraphs in the middle of the page. A blank line starts a new one. */
function Lead({ body, still }: { body: string; still: boolean }) {
  return (
    <Reveal still={still} className="or-lead">
      {body.split(/\n\s*\n/).filter((p) => p.trim()).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </Reveal>
  );
}

/** Screenshots of an app or website on soft panels, with words beside them, taking turns. */
function Screens({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  return (
    <>
      {items<Row>(c).map((row, i) => {
        const href = row.link?.trim() ? linkFor(site, row.link) : contactHref(site);
        return (
          <div key={i} className={cn("or-alt", i % 2 === 1 && "or-flip")}>
            <Reveal still={still}>
              <Shot src={safeUrl(row.photo)} label={row.title || "a screenshot"} />
            </Reveal>
            <Reveal still={still} delay={0.12} className="or-story-t">
              <h2 className="or-h2">{row.title}</h2>
              {row.text && <p className="or-mu">{row.text}</p>}
              {row.label && <a href={href} {...away(href)} className="or-more">{row.label}</a>}
            </Reveal>
          </div>
        );
      })}
    </>
  );
}

type Step = { title?: string; text?: string; photo?: string; points?: string };

/** Numbered steps, each beside a photo, taking turns. */
function Journey({ c, still }: { c: Content; still: boolean }) {
  return (
    <>
      <Reveal still={still} className="or-mid">
        <h2 className="or-h2">{text(c, "title", "How we work")}</h2>
        {text(c, "intro") && <p className="or-mu">{text(c, "intro")}</p>}
      </Reveal>
      {items<Step>(c).map((step, i) => {
        const points = (step.points ?? "").split("\n").map((p) => p.trim()).filter(Boolean);
        return (
          <div key={i} className={cn("or-step", i % 2 === 1 && "or-flip")}>
            <Reveal still={still}>
              <Drift src={safeUrl(step.photo)} label={step.title || "a photo for this step"} speed={-0.06} still={still} />
            </Reveal>
            <Reveal still={still} delay={0.12} className="or-story-t">
              <h3 className="or-h3">
                <span className="or-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                {step.title}
              </h3>
              {step.text && <p className="or-mu">{step.text}</p>}
              {points.length > 0 && (
                <ul className="or-points">
                  {points.map((point, n) => (
                    <li key={n}>{point}</li>
                  ))}
                </ul>
              )}
            </Reveal>
          </div>
        );
      })}
    </>
  );
}

/** "Get in touch": the words and a photo on one side, the form on a white card on the other. */
function Touch({ c, site, first, still }: { c: Content; site: PublishedSite; first: boolean; still: boolean }) {
  const { phone, whatsapp, email } = site.contact;
  const chat = (whatsapp ?? "").replace(/\D/g, "");
  const Heading = first ? "h1" : "h2";

  return (
    <div className="or-touch-grid">
      <Reveal still={still}>
        <Heading className="or-title">{text(c, "title", "Get in touch")}</Heading>
        {(text(c, "text") || text(c, "note")) && <p className="or-mu or-touch-words">{text(c, "text") || text(c, "note")}</p>}
        <div className="or-reach">
          {email && <a href={`mailto:${email}`}>{email}</a>}
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
          {chat && <a href={`https://wa.me/${chat.startsWith("0") ? `234${chat.slice(1)}` : chat}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        </div>
        <Drift src={safeUrl(c.photo)} label="a photo beside the form" speed={-0.07} still={still} />
      </Reveal>
      <Reveal still={still} delay={0.12}>
        <ContactCard site={site.name} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send message")} thanks={text(c, "thanks", "Thank you. We will get back to you soon.")} />
      </Reveal>
    </div>
  );
}

/** Questions across the page, each lifting a little under the pointer. */
function Questions({ c, still }: { c: Content; still: boolean }) {
  return (
    <>
      <Reveal still={still}>
        <h2 className="or-h2 !mb-7">{text(c, "title", "Frequently asked questions")}</h2>
      </Reveal>
      {items<{ q?: string; a?: string }>(c).map((f, i) => (
        <Reveal key={i} still={still}>
          <details className="or-qa">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        </Reveal>
      ))}
    </>
  );
}

function Band({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  const photo = safeUrl(c.photo);
  return (
    <div className="or-band">
      {photo && <Drift src={photo} label="a photo behind the words" speed={-0.09} still={still} />}
      <div className="or-w">
        <Reveal still={still} className="or-mid">
          <h2 className="or-h2">{text(c, "title", "Have a project in mind?")}</h2>
          {text(c, "text") && <p>{text(c, "text")}</p>}
          <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Contact us" fallbackHref={contactHref(site)} arrow={false} className="or-btn mt-2" filled={accentBg} outline={{ borderColor: "#fff", color: "#fff" }} />
        </Reveal>
        <Reveal still={still}>
          <Marks c={c} />
        </Reveal>
      </div>
    </div>
  );
}

function Talk({ c, site, still }: { c: Content; site: PublishedSite; still: boolean }) {
  return (
    <div className="or-w">
      <Reveal still={still} className="or-mid">
        <h2 className="or-h2 whitespace-pre-line">{text(c, "title", "How can we work together?")}</h2>
        {text(c, "text") && <p className="or-mu">{text(c, "text")}</p>}
        <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Contact us" fallbackHref={contactHref(site)} arrow={false} className="or-btn mt-2" filled={accentBg} outline={lineButton} />
      </Reveal>
    </div>
  );
}

/* ---------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu || p.key === "contact");
  const { phone, email, address } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);
  const home = site.pages.find((p) => p.key === "home") ?? site.pages[0];
  const signup = home?.sections.find((s) => s.type === "signup" && !isNewLook(s, site.templateKey));
  const social = ft.showSocial && site.social.length > 0;
  const reach = ft.showContact && !!(phone || email || address);
  // The name in very large type is sized by how long it is, so it always fits on one line.
  const big = `min(178px, ${Math.min(17, 160 / Math.max(1, site.title.length)).toFixed(2)}vw)`;

  return (
    <footer className="or-foot" style={ft.style}>
      <div className="or-w">
        <div className="or-foot-top">
          <h2>We are {site.title}</h2>
          {ft.tagline && <p>{ft.tagline}</p>}
        </div>
        <div className="or-cols" style={ft.cols(Number(ft.showMenu) + Number(social) + Number(reach))}>
          <div>
            <span className="or-logo" style={{ color: "var(--an-tx)" }}>{site.logoPath ? <SiteMark site={site} height="h-8 md:h-10" /> : site.title}</span>
            {signup && (
              <div className="or-signup" data-rz-section={signup.id}>
                <p className="!mb-3" style={{ color: "var(--an-mu)" }}>{text(signup.content, "title", "Get our news by email")}</p>
                <SignupForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(signup.content, "buttonLabel", "Subscribe")} thanks={text(signup.content, "thanks", "Thank you. You are on the list.")} note={text(signup.content, "note")} compact />
              </div>
            )}
          </div>
          {ft.showMenu && (
            <div>
              <b>Company</b>
              {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)}>{p.title}</a>)}
            </div>
          )}
          {social && (
            <div>
              <b>Follow us</b>
              {site.social.map((s) => <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
            </div>
          )}
          {reach && (
            <div>
              <b>Contact</b>
              {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
              {email && <a href={`mailto:${email}`}>{email}</a>}
              {address && <span className="block py-1">{address}</span>}
            </div>
          )}
        </div>
        <div className="or-big" aria-hidden="true" style={{ fontSize: big }}>{site.title}</div>
      </div>
      {ft.links.length > 0 && <div className="or-w"><FooterLinks links={ft.links} wrap={false} /></div>}
      <div className="or-w">
        <div className={cn("or-base", ft.links.length > 0 && "mt-4")}>
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url}>{ft.credit.text}</a>}
        </div>
      </div>
    </footer>
  );
}
