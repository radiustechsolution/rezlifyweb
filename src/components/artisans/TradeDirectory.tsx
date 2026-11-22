"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DescribeProblem } from "@/components/artisans/DescribeProblem";
import { ScalesIcon } from "@/components/lawyers/LawyerParts";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { artisanGroups, professionalGroups, type Side } from "@/lib/trades";
import { cn } from "@/lib/utils";

/** Shorter group names for the shortcuts. */
const shortGroup: Record<string, string> = {
  "home-building": "Home & building",
  vehicles: "Vehicles",
  "phones-appliances": "Phones & appliances",
  fashion: "Fashion",
  beauty: "Beauty",
  "home-care": "Home care",
  "events-food": "Events & food",
  "design-creative": "Design & creative",
  tech: "Tech & IT",
  business: "Business",
  "legal-compliance": "Legal & compliance",
  writing: "Writing",
  learning: "Lessons",
};

/** Words people type that aren't in the trade's name ("hair" → barber, hairstylist; "car" → mechanic). */
const alsoKnownAs: Record<string, string> = {
  electrician: "light wiring socket nepa bulb",
  plumber: "pipe water leak toilet tap borehole",
  carpenter: "wood furniture door bed wardrobe",
  mason: "block building wall bricklayer",
  painter: "paint wall",
  tiler: "tiles floor",
  "pop-installer": "pop ceiling",
  welder: "gate iron metal burglary",
  "aluminium-glass": "window glass aluminium",
  "solar-inverter": "solar inverter battery panel power",
  "ac-fridge": "ac air conditioner fridge freezer cooling",
  "auto-mechanic": "car mechanic engine",
  "auto-electrician": "car battery wiring",
  "panel-beater": "car body dent spray",
  vulcanizer: "tyre tire puncture",
  "motorcycle-mechanic": "okada bike motorcycle",
  "car-wash": "car wash detailing",
  "phone-repair": "phone screen iphone android",
  "laptop-repair": "laptop computer pc",
  "appliance-repair": "tv television microwave appliance",
  "generator-repair": "gen generator",
  tailor: "sew clothes cloth agbada senator gown native",
  shoemaker: "shoe cobbler sandal",
  "gele-beads": "gele beads headtie",
  barber: "hair cut haircut fade beard",
  hairstylist: "hair braids weave wig salon",
  "makeup-artist": "makeup mua face beat",
  "nail-technician": "nails manicure pedicure",
  "lash-technician": "lashes eyelash",
  cleaner: "clean house cleaning",
  fumigation: "pest cockroach rat insect",
  laundry: "wash clothes dry clean",
  gardener: "garden grass lawn flowers",
  "event-planner": "party wedding event",
  "event-decorator": "decor decoration balloon",
  caterer: "food cooking small chops jollof",
  "private-chef": "cook chef food",
  baker: "cake bread pastries",
  "graphic-designer": "logo flyer banner branding design graphics",
  "ui-ux-designer": "app design website design figma ui ux",
  "video-editor": "video editing reels youtube tiktok",
  animator: "animation motion explainer cartoon",
  photographer: "photos pictures photoshoot pre wedding",
  videographer: "video coverage event video drone",
  "ai-video-creator": "ai video avatar faceless ads text to video ugc",
  "ai-content-creator": "ai image ai photos ai art thumbnails ai content",
  "web-developer": "website wordpress online store web",
  "app-developer": "mobile app android ios",
  "it-support": "wifi network computer printer cctv",
  "data-analyst": "excel data dashboard report",
  cybersecurity: "hacked security",
  "hr-consultant": "hr recruitment hiring staff payroll human resources",
  accountant: "accounting bookkeeping books audit",
  "tax-consultant": "tax firs vat tin",
  "business-plan-writer": "business plan proposal pitch",
  "digital-marketer": "marketing ads seo promotion",
  "social-media-manager": "instagram facebook social media page",
  "compliance-consultant": "compliance regulation licence policy",
  "cac-agent": "cac business registration register company incorporation ngo",
  "scuml-agent": "scuml efcc certificate",
  "trademark-agent": "trademark trade mark patent brand logo copyright",
  "nafdac-agent": "nafdac son product registration mancap",
  "company-secretary": "annual returns company records",
  copywriter: "content writing articles blog captions",
  "cv-writer": "cv resume cover letter",
  translator: "translation french yoruba igbo hausa",
  "home-tutor": "lesson teacher waec jamb maths english",
  "music-teacher": "piano guitar keyboard drums singing",
  "coding-teacher": "learn coding programming python",
};

/**
 * Every trade as a calm neutral tile with its name under it.
 * Search comes first (any word: "hair", "car", "AC"); then jump to a group. On wide screens the
 * groups sit in a menu on the left that follows you as you scroll and marks where you are.
 */
export function TradeDirectory({ side = "artisan" }: { side?: Side }) {
  const tradeGroups = side === "professional" ? professionalGroups : artisanGroups;
  const [q, setQ] = useState("");
  const [active, setActive] = useState(tradeGroups[0].slug);
  const term = q.trim().toLowerCase();

  // Lawyers have their own directory, so "lawyer" finds that tile too.
  const lawyerMatch = !term || "lawyer legal solicitor barrister advocate court".includes(term) || term.includes("lawyer");

  const groups = useMemo(() => {
    if (!term) return tradeGroups;
    return tradeGroups
      .map((g) => ({
        ...g,
        trades: g.trades.filter((t) => `${t.name} ${alsoKnownAs[t.slug] ?? ""} ${g.name}`.toLowerCase().includes(term)),
      }))
      .filter((g) => g.trades.length || (g.slug === "legal-compliance" && lawyerMatch));
  }, [term, tradeGroups, lawyerMatch]);

  // Highlight the group being read.
  useEffect(() => {
    if (term) return;
    const sections = tradeGroups.map((g) => document.getElementById(`group-${g.slug}`)).filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id.replace("group-", ""));
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [term, tradeGroups]);

  function jump(slug: string) {
    setQ("");
    setActive(slug);
    window.requestAnimationFrame(() => document.getElementById(`group-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const total = tradeGroups.reduce((n, g) => n + g.trades.length, 0);

  return (
    <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
      {/* Wide screens: group menu that stays in view */}
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-2 px-2.5 text-xs font-bold uppercase tracking-[0.1em] text-subtle">Browse</p>
          <nav aria-label="Trade groups" className="space-y-0.5">
            {tradeGroups.map((g) => {
              const on = !term && active === g.slug;
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => jump(g.slug)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition-colors",
                    on ? "bg-card text-ink shadow-[var(--shadow-card)]" : "text-ink-3 hover:bg-card/70 hover:text-ink",
                  )}
                >
                  <TradeIcon group={g.slug} size="sm" className={on ? "!bg-ink !text-white" : undefined} />
                  <span className="flex-1 truncate">{shortGroup[g.slug] ?? g.name}</span>
                  <span className="text-xs font-medium text-subtle">{g.trades.length}</span>
                </button>
              );
            })}
          </nav>
          <BecomeCard side={side} className="mt-6" />
        </div>
      </aside>

      <div className="min-w-0">
        {/* Search first: most people know what they need */}
        <label className="relative block">
          <span className="sr-only">{side === "professional" ? "Search services" : "Search trades"}</span>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="trade-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={side === "professional" ? `Search ${total} services, e.g. logo, website, HR` : `Search ${total} trades, e.g. hair, car, AC`}
            className="h-13 w-full rounded-2xl border border-line-strong bg-card py-3.5 pl-12 pr-12 text-[15px] shadow-[var(--shadow-card)] placeholder:text-subtle focus:border-ink/40 focus:outline-none"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
        </label>

        {/* Phones and tablets: group shortcuts */}
        {!term ? (
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {tradeGroups.map((g) => {
              const on = active === g.slug;
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => jump(g.slug)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex h-10 shrink-0 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-sm font-semibold transition-colors",
                    on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-3",
                  )}
                >
                  <TradeIcon group={g.slug} size="sm" className="!h-7 !w-7 !rounded-full" />
                  {shortGroup[g.slug] ?? g.name}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Trades */}
        <div className="mt-8 space-y-10">
          {groups.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
              <p className="font-bold">No trade matches &quot;{q.trim()}&quot;</p>
              <p className="mt-1 text-sm text-muted">Try another word, like &quot;repair&quot; or &quot;hair&quot;.</p>
              <button type="button" onClick={() => setQ("")} className="mt-4 text-sm font-semibold underline underline-offset-4">
                See all trades
              </button>
              <button
                type="button"
                onClick={() => document.getElementById("describe")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="mt-2 block w-full text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Or describe the problem and we&apos;ll find who can help
              </button>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.slug} id={`group-${g.slug}`} className="scroll-mt-28" aria-labelledby={`title-${g.slug}`}>
                <div className="flex items-baseline gap-2 border-b border-line pb-2.5">
                  <h2 id={`title-${g.slug}`} className="text-base font-extrabold tracking-[-0.01em] sm:text-lg">
                    {g.name}
                  </h2>
                  <span className="text-sm text-subtle">{g.trades.length + (g.slug === "legal-compliance" && lawyerMatch ? 1 : 0)}</span>
                </div>
                <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 xl:grid-cols-6">
                  {/* Lawyers have their own directory: checked profiles, no bookings */}
                  {g.slug === "legal-compliance" && lawyerMatch ? (
                    <li>
                      <Link
                        href="/lawyers"
                        className="group flex h-full flex-col items-center gap-2.5 rounded-2xl border border-line bg-card px-2 pb-3.5 pt-4 text-center transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-[var(--shadow-card)] active:scale-[0.98]"
                      >
                        <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#F1F0EC] text-[#1F2421] transition-transform duration-300 group-hover:scale-105" aria-hidden>
                          <ScalesIcon className="h-7 w-7" />
                        </span>
                        <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink sm:text-sm">Lawyers</span>
                      </Link>
                    </li>
                  ) : null}
                  {g.trades.map((t) => (
                    <li key={t.slug}>
                      <Link
                        href={`/hire/${t.slug}`}
                        className="group flex h-full flex-col items-center gap-2.5 rounded-2xl border border-line bg-card px-2 pb-3.5 pt-4 text-center transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-[var(--shadow-card)] active:scale-[0.98]"
                      >
                        <TradeIcon trade={t.slug} group={g.slug} size="lg" className="transition-transform duration-300 group-hover:scale-105" />
                        <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink sm:text-sm">{t.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        {/* Still not sure? Describe the problem (last, after the tiles and search) */}
        <div id="describe" className="mt-12 scroll-mt-28">
          <DescribeProblem
            examples={
              side === "professional"
                ? ["I need a logo for my bakery", "Build a website for my school", "Recruit 3 sales reps", "Register my business with CAC"]
                : undefined
            }
            onSearchInstead={(word) => {
              setQ(word);
              window.requestAnimationFrame(() => document.getElementById("trade-search")?.focus());
            }}
          />
        </div>

        <BecomeCard side={side} className="mt-10 lg:hidden" />
      </div>
    </div>
  );
}

function BecomeCard({ className }: { side: Side; className?: string }) {
  return (
    <div className={cn("rounded-[20px] border border-line bg-card p-5", className)}>
      <p className="text-[15px] font-extrabold">Do you offer a service?</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Artisans and professionals: get hired by customers near you or anywhere in Nigeria, show your best work and get paid safely through Rezlify.
      </p>
      <Link
        href="/account/business"
        className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold text-ink transition-colors hover:bg-sand"
      >
        Get hired on Rezlify
      </Link>
    </div>
  );
}
