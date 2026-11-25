"use client";

import { Icon, newTab, useBiz } from "@/components/biz/kit";
import type { PortfolioProject } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import type { SvcView } from "./pages";
import {
  About,
  Areas,
  btn,
  card,
  Contact,
  Cta,
  Faq,
  Gallery,
  OfferPhoto,
  Offers,
  Packages,
  Photo,
  Projects,
  QuickLink,
  RequestSection,
  SECTION,
  Stats,
  Steps,
  T,
  useBadgeList,
  useBook,
  useOffers,
  useSvc,
  Voices,
  WRAP,
} from "./SvcApp";

/**
 * The website's own pages besides home (Services template websites): Services, each service,
 * About, Work, Contact and each project. They reuse the home page's sections, so whatever the
 * owner writes or picks shows the same everywhere, and every page ends with the request form.
 */

export function SvcPageView({ view }: { view: SvcView }) {
  switch (view.kind) {
    case "services":
      return <ServicesPage />;
    case "service":
      return <ServicePage slug={view.slug} />;
    case "about":
      return <AboutPage />;
    case "work":
      return <WorkPage />;
    case "contact":
      return <ContactPage />;
    case "project":
      return <ProjectPage project={view.project} />;
  }
}

/* --------------------------------- helpers --------------------------------- */

/** What this website can show, by section. */
function useHas() {
  const { on } = useBiz();
  const { hero } = useSvc();
  return {
    on: (k: Parameters<typeof on.includes>[0]) => on.includes(k),
    requests: on.includes("request") || hero === "split" || hero === "overlap",
    voices: on.includes("reviews") ? ("reviews" as const) : on.includes("testimonials") ? ("testimonials" as const) : null,
  };
}

type Crumb = { label: string; href?: string };

/** Home › Services › Deep cleaning */
function Crumbs({ items, dark }: { items: Crumb[]; dark: boolean }) {
  const { homeHref } = useBiz();
  const all: Crumb[] = [{ label: "Home", href: homeHref }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={cn("flex flex-wrap items-center gap-1.5 text-[13px]", dark ? "text-[var(--sv-dark-ink)]/60" : "text-[var(--sv-muted)]")}>
      {all.map((c, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 ? <Icon name="right" className="h-3.5 w-3.5 opacity-60" /> : null}
          {c.href && i < all.length - 1 ? (
            <a href={c.href} className="hover:underline hover:underline-offset-4">
              {c.label}
            </a>
          ) : (
            <span aria-current={i === all.length - 1 ? "page" : undefined} className={cn(i === all.length - 1 && "font-semibold", dark ? "text-[var(--sv-dark-ink)]" : "text-[var(--sv-ink)]")}>
              {c.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** Whether this template's page tops are dark (Bold). */
function useDarkTop(): boolean {
  return useSvc().template === "svc-bold";
}

/**
 * The top of an inner page: where you are, a big title, a line under it, and the main buttons.
 * Words come from texts under {id}/… so the owner can change them like any other.
 */
function PageTop({ id, crumbs, kicker, title, intro, buttons = true }: { id: string; crumbs: Crumb[]; kicker: string; title: string; intro?: string | null; buttons?: boolean }) {
  const dark = useDarkTop();
  const { spec } = useSvc();
  const book = useBook();
  return (
    <section className={cn("relative isolate overflow-hidden", dark ? "bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]" : "bg-[var(--sv-soft)]")}>
      <span aria-hidden className="absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-[var(--sv-accent)] opacity-[0.12] blur-3xl" />
      <div className={cn(WRAP, "py-14 @3xl:py-20")}>
        <Crumbs items={crumbs} dark={dark} />
        <p className={cn("mt-8 text-[12px] font-bold uppercase tracking-[0.16em]", dark ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")}>
          <T k={`${id}/kicker`} def={kicker} max={40} />
        </p>
        <h1 className={cn("mt-3 max-w-3xl break-words text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] @3xl:text-[56px]", spec.caps && "uppercase leading-[1]")}>
          <T k={`${id}/title`} def={title} max={90} />
        </h1>
        <T k={`${id}/intro`} def={intro} as="p" max={240} className={cn("mt-5 block max-w-2xl text-[17px] leading-relaxed @3xl:text-lg", dark ? "text-[var(--sv-dark-ink)]/70" : "text-[var(--sv-muted)]")} />
        {buttons ? (
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
              {book.label}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
            <QuickLink kind={dark ? "ghost-dark" : "ghost"} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/**
 * The page's sections, one after another, with every other one on the soft background
 * (bands like the closing band keep their own).
 */
function Stack({ parts }: { parts: [string, React.ReactNode | null | false][] }) {
  const shown = parts.filter(([, node]) => Boolean(node)) as [string, React.ReactNode][];
  let soft = true;
  return (
    <>
      {shown.map(([key, node]) => {
        const band = key === "cta" || key === "highlights";
        const bg = !band && (soft = !soft);
        return (
          <section key={key} id={key} className={cn(!band && SECTION, band && "scroll-mt-20", bg && "bg-[var(--sv-soft)]")}>
            {node}
          </section>
        );
      })}
    </>
  );
}

/* --------------------------------- services -------------------------------- */

function ServicesPage() {
  const has = useHas();
  const offers = useOffers();
  return (
    <>
      <PageTop
        id="page-services"
        crumbs={[{ label: "Services" }]}
        kicker="Services"
        title="Everything we can do for you"
        intro="Choose a service to see how it works, or send us a request and we'll reply with a price."
      />
      <Stack
        parts={[
          ["offerings", offers.length ? <Offers all /> : null],
          ["packages", has.on("packages") && <Packages />],
          ["steps", has.on("steps") && <Steps />],
          ["faq", has.on("faq") && <Faq />],
          ["cta", has.on("cta") && <Cta />],
          ["request", has.requests && <RequestSection />],
        ]}
      />
    </>
  );
}

/** One service: what it is, its photo and price, how it works, reviews, questions, and a request form with it chosen. */
function ServicePage({ slug }: { slug: string }) {
  const { pageHref } = useBiz();
  const { spec } = useSvc();
  const dark = useDarkTop();
  const has = useHas();
  const offers = useOffers();
  const book = useBook();
  const badges = useBadgeList();
  const at = offers.findIndex((o) => o.key === slug);
  if (at < 0) return <Missing />;
  const o = offers[at];
  const others = offers.filter((x) => x.key !== slug).slice(0, 6);
  const id = `service/${o.key}`;

  return (
    <>
      <section className={cn("relative isolate overflow-hidden", dark ? "bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]" : "bg-[var(--sv-soft)]")}>
        <div className={cn(WRAP, "grid items-center gap-10 py-14 @3xl:py-20 @5xl:grid-cols-[1.1fr_1fr] @5xl:gap-16")}>
          <div className="min-w-0">
            <Crumbs items={[{ label: "Services", href: pageHref?.("services") }, { label: o.title }]} dark={dark} />
            <h1 className={cn("mt-8 break-words text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] @3xl:text-[54px]", spec.caps && "uppercase leading-[1]")}>{o.title}</h1>
            {o.text ? <p className={cn("mt-5 max-w-xl text-[17px] leading-relaxed @3xl:text-lg", dark ? "text-[var(--sv-dark-ink)]/75" : "text-[var(--sv-muted)]")}>{o.text}</p> : null}
            {o.price ? <p className="mt-6 text-[28px] font-extrabold tracking-[-0.02em]">{o.price}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
                <T k="service/book" def="Book this service" max={30} />
                <Icon name="arrow" className="h-4 w-4" />
              </a>
              <QuickLink kind={dark ? "ghost-dark" : "ghost"} />
            </div>
            {badges.length ? (
              <ul className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold", dark ? "text-[var(--sv-dark-ink)]/80" : "text-[var(--sv-ink)]/80")}>
                {badges.slice(0, 4).map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <Icon name="check" className={cn("h-4 w-4", dark ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")} stroke={2.2} />
                    {b}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <OfferPhoto i={at} className="h-[280px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[440px]" />
        </div>
      </section>

      <Stack
        parts={[
          [
            "details",
            // The owner's own words about this service (the template's until they write theirs).
            <div key="d" className={cn(WRAP, "max-w-3xl")}>
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">
                <T k="service/about-kicker" def="About this service" max={40} />
              </p>
              <T k={`${id}/body`} def={`We handle ${o.title.toLowerCase()} with care, from the first call to the finished job. Tell us what you need and we'll reply with a price and a time that suits you.`} as="p" multiline max={300} className="mt-4 block whitespace-pre-line text-[19px] leading-relaxed text-[var(--sv-ink)]/85 @3xl:text-[21px]" />
            </div>,
          ],
          ["steps", has.on("steps") && <Steps />],
          ["voices", has.voices && <Voices k={has.voices} />],
          ["faq", has.on("faq") && <Faq />],
          ["areas", has.on("areas") && <Areas />],
          ["more", others.length ? <OtherServices list={others} /> : null],
          ["request", has.requests && <RequestSection preset={o.title} />],
        ]}
      />
    </>
  );
}

function OtherServices({ list }: { list: ReturnType<typeof useOffers> }) {
  return (
    <div className={WRAP}>
      <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">
        <T k="service/more-kicker" def="More services" max={40} />
      </p>
      <h2 className="mt-3 text-[28px] font-extrabold tracking-[-0.03em] @3xl:text-[38px]">
        <T k="service/more-title" def="You might also need" max={60} />
      </h2>
      <div className="mt-8 grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {list.map((o) => (
          <a key={o.key} href={o.href ?? undefined} className={cn(card, "group flex items-center gap-4 p-5 transition hover:border-[var(--sv-accent)]")}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--rz-r-sm)] bg-[var(--sv-accent-soft)] font-extrabold text-[var(--accent-text)]">{o.title.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{o.title}</span>
              {o.price ? <span className="block text-sm text-[var(--sv-muted)]">{o.price}</span> : null}
            </span>
            <Icon name="arrow" className="h-4 w-4 shrink-0 text-[var(--sv-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]" />
          </a>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------- about ---------------------------------- */

function AboutPage() {
  const { name, shop, site } = useBiz();
  const has = useHas();
  return (
    <>
      <PageTop id="page-about" crumbs={[{ label: "About" }]} kicker="About us" title={shop?.name ?? site.shop.name} intro={name !== (shop?.name ?? site.shop.name) ? name : null} />
      <Stack
        parts={[
          ["about", has.on("about") && <About />],
          ["highlights", has.on("highlights") && <Stats />],
          ["steps", has.on("steps") && <Steps />],
          ["voices", has.voices && <Voices k={has.voices} />],
          ["gallery", has.on("gallery") && <Gallery />],
          ["cta", has.on("cta") && <Cta />],
          ["request", has.requests && <RequestSection />],
        ]}
      />
    </>
  );
}

/* ----------------------------------- work ---------------------------------- */

function WorkPage() {
  const { c, shop } = useBiz();
  const has = useHas();
  const photos = (c.galleryPhotos ?? []).some((p) => p.url);
  const projects = (shop?.portfolio?.length ?? 0) > 0;
  return (
    <>
      <PageTop id="page-work" crumbs={[{ label: "Our work" }]} kicker="Our work" title="Jobs we're proud of" intro="A look at what we've done for customers. Like what you see? Send us a request." />
      <Stack
        parts={[
          ["portfolio", projects && has.on("portfolio") && <Projects all />],
          ["gallery", photos && has.on("gallery") && <Gallery all />],
          ["voices", has.voices && <Voices k={has.voices} />],
          ["request", has.requests && <RequestSection />],
        ]}
      />
    </>
  );
}

/* --------------------------------- contact --------------------------------- */

function ContactPage() {
  const has = useHas();
  return (
    <>
      <PageTop id="page-contact" crumbs={[{ label: "Contact" }]} kicker="Contact" title="Let's talk about your job" intro="Call, chat or send a request. We reply quickly." buttons={false} />
      <Stack
        parts={[
          ["request", has.requests && <RequestSection />],
          ["contact", <Contact key="c" />],
          ["areas", has.on("areas") && <Areas />],
          ["faq", has.on("faq") && <Faq />],
        ]}
      />
    </>
  );
}

/* --------------------------------- project --------------------------------- */

function monthLabel(ym: string | null): string | null {
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, 1).toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

/** One project: every photo, the story, when it was done, and more work. */
function ProjectPage({ project: p }: { project: PortfolioProject }) {
  const { pageHref, shop } = useBiz();
  const { spec } = useSvc();
  const dark = useDarkTop();
  const has = useHas();
  const when = monthLabel(p.completedOn);
  const [first, ...rest] = p.photos;
  const more = (shop?.portfolio?.length ?? 0) > 1;

  return (
    <>
      <section className={cn(dark ? "bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]" : "bg-[var(--sv-soft)]")}>
        <div className={cn(WRAP, "py-14 @3xl:py-20")}>
          <Crumbs items={[{ label: "Our work", href: pageHref?.("work") }, { label: p.title }]} dark={dark} />
          <p className={cn("mt-8 text-[12px] font-bold uppercase tracking-[0.16em]", dark ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")}>{p.trade?.name ?? "Project"}</p>
          <h1 className={cn("mt-3 max-w-3xl break-words text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] @3xl:text-[54px]", spec.caps && "uppercase leading-[1]")}>{p.title}</h1>
          <div className={cn("mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold", dark ? "text-[var(--sv-dark-ink)]/70" : "text-[var(--sv-muted)]")}>
            {when ? (
              <span className="flex items-center gap-2">
                <Icon name="calendar" className="h-4 w-4" />
                {when}
              </span>
            ) : null}
            {p.verified ? (
              <span className="flex items-center gap-2">
                <Icon name="shield" className="h-4 w-4" />
                Done for a customer through Rezlify
              </span>
            ) : null}
            {p.link ? (
              <a href={p.link} {...newTab} className="flex items-center gap-2 hover:underline hover:underline-offset-4">
                <Icon name="link" className="h-4 w-4" />
                {p.linkHost ?? "See it live"}
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className={SECTION}>
        <div className={cn(WRAP, "grid gap-10 @5xl:grid-cols-[1.5fr_1fr] @5xl:gap-14")}>
          <div className="grid gap-3 @3xl:gap-4">
            {first ? <Photo src={first.url} className="aspect-[4/3] w-full rounded-[var(--rz-r-lg)]" /> : null}
            {rest.length ? (
              <div className="grid grid-cols-2 gap-3 @3xl:gap-4">
                {rest.map((ph) => (
                  <Photo key={ph.id} src={ph.url} className="aspect-square w-full rounded-[var(--rz-r-md)]" />
                ))}
              </div>
            ) : null}
          </div>
          <div className="@5xl:sticky @5xl:top-28 @5xl:self-start">
            {p.description ? <p className="whitespace-pre-line text-[17px] leading-relaxed text-[var(--sv-ink)]/85">{p.description}</p> : null}
            <ProjectAsk title={p.title} />
          </div>
        </div>
      </section>

      <Stack
        parts={[
          ["portfolio", more && <Projects all except={p.id} title="More of our work" />],
          ["request", has.requests && <RequestSection />],
        ]}
      />
    </>
  );
}

function ProjectAsk({ title }: { title: string }) {
  const book = useBook();
  return (
    <div className={cn(card, "mt-8 p-6")}>
      <p className="font-bold">
        <T k="project/ask-title" def="Want something like this?" max={60} />
      </p>
      <T k="project/ask-text" def="Tell us about your job and we'll reply with a price." as="p" max={160} className="mt-1 block text-sm text-[var(--sv-muted)]" />
      <div className="mt-5 flex flex-col gap-2.5">
        <a href={book.href} {...(book.external ? newTab : {})} aria-label={`${book.label}: ${title}`} className={cn(btn("solid"), "w-full")}>
          {book.label}
        </a>
        <QuickLink kind="ghost" size="md" className="w-full" />
      </div>
    </div>
  );
}

function Missing() {
  const { pageHref, homeHref } = useBiz();
  return (
    <section className={cn(WRAP, "py-24 text-center")}>
      <p className="text-2xl font-extrabold">This service isn&apos;t listed any more</p>
      <p className="mt-2 text-[var(--sv-muted)]">Have a look at what we offer now.</p>
      <a href={pageHref?.("services") ?? homeHref} className={cn(btn("solid"), "mt-6")}>
        See our services
      </a>
    </section>
  );
}
