import Link from "next/link";
import { findTrade } from "@/lib/trades";

/** Simple line drawings for the trades people book most. */
const icons: Record<string, React.ReactNode> = {
  barber: (
    <>
      <circle cx="6" cy="7" r="2.5" />
      <circle cx="6" cy="17" r="2.5" />
      <path d="M8.2 8.3 20 16M8.2 15.7 20 8" />
    </>
  ),
  hairstylist: (
    <>
      <path d="M5 4h14v4H5zM7 8v12M10 8v12M13 8v12M16 8v12" />
    </>
  ),
  tailor: (
    <>
      <path d="M17 3 7 21" />
      <circle cx="17.5" cy="4.5" r="1" />
      <path d="M4 12c3-3 6 3 9 0s6 3 7 0" />
    </>
  ),
  "makeup-artist": (
    <>
      <path d="M9 21h6v-8H9zM10 13V8l2-5 2 5v5" />
    </>
  ),
  plumber: (
    <>
      <path d="M4 9h7a3 3 0 0 1 3 3v8M14 20h4M4 6v6M11 9V5h4" />
    </>
  ),
  electrician: <path d="M13 2 5 14h6l-1 8 8-12h-6l1-8Z" />,
  "auto-mechanic": (
    <>
      <path d="M3 14l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4H3z" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="16.5" cy="18" r="1.5" />
      <path d="M3 14h18" />
    </>
  ),
  cleaner: (
    <>
      <path d="M14 3 9 13M6 13h8l-1 8H5z" />
      <path d="M8 17h3" />
    </>
  ),
};

const popular = ["barber", "tailor", "hairstylist", "makeup-artist", "plumber", "electrician", "auto-mechanic", "cleaner"];

/** Home page: the trades people book most, and a link to all of them. */
export function BookArtisan() {
  return (
    <section className="container-x pt-8 sm:pt-14">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] sm:text-3xl">Book an artisan</h2>
          <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">Barbers, tailors, plumbers and more. Closest to you first.</p>
        </div>
        <Link href="/artisans" className="shrink-0 text-sm font-semibold text-ink underline-offset-4 hover:underline">
          All trades
        </Link>
      </div>

      <div className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-6 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-8">
        {popular.map((slug) => {
          const trade = findTrade(slug);
          if (!trade) return null;
          return (
            <Link
              key={slug}
              href={`/artisans/${slug}`}
              className="group flex w-[38%] shrink-0 snap-start flex-col gap-3 rounded-[18px] border border-line bg-card p-4 transition-[border-color,box-shadow] hover:border-ink/20 hover:shadow-[var(--shadow-card)] min-[480px]:w-[27%] sm:w-auto"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {icons[slug]}
                </svg>
              </span>
              <span className="text-sm font-bold leading-tight">{trade.name.split(" / ")[0].replace(" and braider", "")}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
