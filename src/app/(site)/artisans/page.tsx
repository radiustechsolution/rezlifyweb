import type { Metadata } from "next";
import Link from "next/link";
import { ScalesIcon } from "@/components/lawyers/LawyerParts";
import { Trophy } from "@/components/artisans/Star";
import { TradeDirectory } from "@/components/artisans/TradeDirectory";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { artisanGroups, professionalGroups, type Side } from "@/lib/trades";
import { cn } from "@/lib/utils";

type Props = { searchParams: Promise<{ side?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const pro = (await searchParams).side === "professionals";
  return pro
    ? {
        title: "Hire a professional · Rezlify",
        description: "Graphic designers, web developers, HR consultants, accountants, CAC agents, tutors and more. Online or near you, paid safely through Rezlify.",
        alternates: { canonical: "/artisans?side=professionals" },
      }
    : {
        title: "Book an artisan near you · Rezlify",
        description: "Barbers, tailors, plumbers, electricians, makeup artists, mechanics and more across Nigeria. See who's closest and who comes to you.",
        alternates: { canonical: "/artisans" },
      };
}

const count = (groups: typeof artisanGroups) => groups.reduce((n, g) => n + g.trades.length, 0);

const doors: { side: Side; href: string; title: string; body: string; examples: { trade: string; group: string }[] }[] = [
  {
    side: "artisan",
    href: "/artisans",
    title: "Artisans",
    body: "Hands-on work near you. Barbers, tailors, plumbers, mechanics and more.",
    examples: [
      { trade: "barber", group: "beauty" },
      { trade: "tailor", group: "fashion" },
      { trade: "electrician", group: "home-building" },
    ],
  },
  {
    side: "professional",
    href: "/artisans?side=professionals",
    title: "Professionals",
    body: "Designers, developers, HR, accountants, CAC agents, tutors. Online or near you.",
    examples: [
      { trade: "graphic-designer", group: "design-creative" },
      { trade: "web-developer", group: "tech" },
      { trade: "hr-consultant", group: "business" },
    ],
  },
];

const promises = [
  {
    title: "Pay safely",
    body: "Your money is held by Rezlify until the job is done.",
    icon: <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z M9 12l2 2 4-4" />,
  },
  {
    title: "Real people",
    body: "ID-checked pros with reviews from paid jobs.",
    icon: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" />
      </>
    ),
  },
  {
    title: "Ranked monthly",
    body: "Stars from happy customers decide who's on top.",
    icon: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  },
];

/** Hire: artisans and professionals, as icon tiles grouped by kind of work. */
export default async function HirePage({ searchParams }: Props) {
  const side: Side = (await searchParams).side === "professionals" ? "professional" : "artisan";
  const pro = side === "professional";

  return (
    <div className="container-x py-6 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Hire on Rezlify</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">{pro ? "Hire a professional" : "What do you need done?"}</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">
        {pro
          ? "Skilled people for your business and your life. Work online with anyone in Nigeria, or meet someone near you."
          : "Pick a trade to see artisans closest to you, and who comes to you."}
      </p>

      {/* Two doors: artisans and professionals */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3" role="tablist" aria-label="Who do you want to hire?">
        {doors.map((d) => {
          const on = d.side === side;
          const groups = d.side === "professional" ? professionalGroups : artisanGroups;
          return (
            <Link
              key={d.side}
              href={d.href}
              role="tab"
              aria-selected={on}
              scroll={false}
              className={cn(
                "group relative overflow-hidden rounded-[22px] border p-3.5 transition-[border-color,box-shadow,background-color] sm:p-5",
                on ? "border-ink bg-ink text-white shadow-[0_12px_30px_-14px_rgb(11_15_14/0.55)]" : "border-line bg-card hover:border-ink/25 hover:shadow-[var(--shadow-card)]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-extrabold tracking-[-0.01em] sm:text-xl">
                    {d.title}
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", on ? "bg-white/15 text-white" : "bg-sand text-ink-3")}>{count(groups)}</span>
                  </p>
                  <p className={cn("mt-1 hidden text-sm leading-snug sm:block", on ? "text-white/75" : "text-muted")}>{d.body}</p>
                </div>
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 sm:flex",
                    on ? "bg-white text-ink" : "bg-sand text-ink-3",
                  )}
                >
                  →
                </span>
              </div>
              <div className="mt-3 flex -space-x-2 sm:mt-4">
                {d.examples.map((e) => (
                  <TradeIcon key={e.trade} trade={e.trade} group={e.group} size="md" className={cn("!h-9 !w-9 ring-2 sm:!h-11 sm:!w-11", on ? "ring-ink" : "ring-card")} />
                ))}
              </div>
            </Link>
          );
        })}
      </div>

      {/* What Rezlify promises */}
      <ul className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
        {promises.map((p) => (
          <li key={p.title} className="flex min-w-[15rem] items-start gap-3 rounded-2xl bg-card px-3.5 py-3 ring-1 ring-line sm:min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-brand-700">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {p.icon}
              </svg>
            </span>
            <span>
              <span className="block text-sm font-bold">{p.title}</span>
              <span className="block text-xs leading-snug text-muted">{p.body}</span>
            </span>
          </li>
        ))}
      </ul>

      <Link
        href="/artisans/rankings"
        className="group mt-4 flex items-center gap-3 rounded-2xl bg-[#FFF8DC] px-4 py-3 text-[#5C4400] transition-colors hover:bg-[#FFF3C4] sm:inline-flex sm:pr-5"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE98F] text-[#7A5A00]">
          <Trophy className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold">Top {pro ? "professionals" : "artisans"} this month</span>
          <span className="block text-xs">See who&apos;s leading in your town, your state and Nigeria</span>
        </span>
        <span aria-hidden className="text-lg transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </Link>

      {pro ? (
        <Link
          href="/lawyers"
          className="group mt-3 flex items-center gap-3 rounded-2xl bg-[#2B2118] px-4 py-3 text-white transition-colors hover:bg-[#3D2F22] sm:ml-3 sm:mt-4 sm:inline-flex sm:pr-5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E9D8BE]">
            <ScalesIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold">Find a lawyer</span>
            <span className="block text-xs text-[#E9D8BE]">Checked lawyers near you. Contact them directly.</span>
          </span>
          <span aria-hidden className="text-lg transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      ) : null}

      <div className="mt-6 sm:mt-8">
        <TradeDirectory key={side} side={side} />
      </div>
    </div>
  );
}
