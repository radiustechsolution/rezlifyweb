import type { Metadata } from "next";
import Link from "next/link";
import { HireBackdrop } from "@/components/artisans/HireBackdrop";
import { TradeDirectory } from "@/components/artisans/TradeDirectory";
import { ScalesIcon } from "@/components/lawyers/LawyerParts";
import { artisanGroups, professionalGroups, type Side } from "@/lib/trades";
import { cn } from "@/lib/utils";

type Props = { searchParams: Promise<{ side?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const pro = (await searchParams).side === "professionals";
  return pro
    ? {
        title: "Hire a professional · Rezlify",
        description: "Graphic designers, web developers, HR consultants, accountants, CAC agents, tutors and more. Online or near you, paid safely through Rezlify.",
        alternates: { canonical: "/hire?side=professionals" },
      }
    : {
        title: "Book an artisan near you · Rezlify",
        description: "Barbers, tailors, plumbers, electricians, makeup artists, mechanics and more across Nigeria. See who's closest and who comes to you.",
        alternates: { canonical: "/hire" },
      };
}

const count = (groups: typeof artisanGroups) => groups.reduce((n, g) => n + g.trades.length, 0);

const tabs: { side: Side; href: string; label: string; hint: string; total: number }[] = [
  { side: "artisan", href: "/hire", label: "Artisans", hint: "Hands-on work near you", total: count(artisanGroups) },
  { side: "professional", href: "/hire?side=professionals", label: "Professionals", hint: "Online or near you", total: count(professionalGroups) },
];

const promises = ["Your money is held until the job is done", "ID-checked people", "Reviews only from paid jobs"];

const quiet =
  "group inline-flex h-10 items-center gap-2 rounded-full border border-line bg-card pl-1.5 pr-4 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/20 hover:text-ink";

/** Hire: artisans and professionals. Artisans by default; one switch, one search, then the trades as calm tiles. */
export default async function HirePage({ searchParams }: Props) {
  const side: Side = (await searchParams).side === "professionals" ? "professional" : "artisan";
  const pro = side === "professional";

  return (
    <div className="pb-6 sm:pb-10">
      <HireBackdrop side={side} className="pb-8 pt-8 sm:pb-12 sm:pt-14">
        <div className="container-x">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl">{pro ? "Hire a professional" : "What do you need done?"}</h1>
              <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">
                {pro
                  ? "Skilled people for your business and your life. Work online with anyone in Nigeria, or meet someone near you."
                  : "Pick a trade to see artisans closest to you, and who comes to you."}
              </p>
            </div>

            {/* Who to hire: a plain two-way switch */}
            <nav aria-label="Who do you want to hire?" className="grid w-full shrink-0 grid-cols-2 rounded-2xl bg-sand/80 p-1 ring-1 ring-line backdrop-blur sm:w-auto sm:min-w-[420px]">
              {tabs.map((t) => {
                const on = t.side === side;
                return (
                  <Link
                    key={t.side}
                    href={t.href}
                    scroll={false}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-3 py-2.5 text-center transition-[background-color,box-shadow,color] sm:px-5",
                      on ? "bg-card text-ink shadow-[0_1px_3px_rgb(11_15_14/0.12)]" : "text-ink-3 hover:text-ink",
                    )}
                  >
                    <span className="flex items-center justify-center gap-1.5 text-sm font-extrabold sm:text-[15px]">
                      {t.label}
                      <span className="text-xs font-semibold text-subtle">{t.total}</span>
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-muted sm:text-xs">{t.hint}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Why it's safe, in one quiet line */}
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
            {promises.map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
                {p}
              </span>
            ))}
          </p>

          {/* Lawyers have their own directory */}
          {pro ? (
            <div className="mt-4">
              <Link href="/lawyers" className={cn(quiet, "shrink-0")}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-ink">
                  <ScalesIcon className="h-3.5 w-3.5" />
                </span>
                Find a lawyer
                <span aria-hidden className="text-subtle transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            </div>
          ) : null}

        </div>
      </HireBackdrop>

      <div className="container-x">
        <TradeDirectory key={side} side={side} />
      </div>
    </div>
  );
}
