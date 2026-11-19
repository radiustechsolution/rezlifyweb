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

/** Short names for the chips: "Tailor / fashion designer" → "Tailor". */
const short = (name: string) => name.split(" / ")[0].replace(" and braider", "");

/**
 * Home page: a slim band for artisans, placed after the first listings so buying and selling
 * stay the main thing. Left: book one (the most-booked trades). Right: become one.
 */
export function BookArtisan({ className }: { className?: string }) {
  return (
    <section aria-label="Artisans" className={className}>
      <div className="grid grid-cols-1 overflow-hidden rounded-[20px] border border-line bg-card lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-[-0.01em] sm:text-xl">Need a barber, tailor or plumber?</h2>
              <p className="mt-0.5 text-sm text-muted">Book artisans near you. See who&apos;s closest and who comes to you.</p>
            </div>
            <Link href="/artisans" className="hidden shrink-0 text-sm font-semibold text-ink underline-offset-4 hover:underline sm:block">
              All trades
            </Link>
          </div>

          <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {popular.map((slug) => {
              const trade = findTrade(slug);
              if (!trade) return null;
              return (
                <Link
                  key={slug}
                  href={`/artisans/${slug}`}
                  className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line-strong bg-card pl-2 pr-4 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      {icons[slug]}
                    </svg>
                  </span>
                  {short(trade.name)}
                </Link>
              );
            })}
            <Link href="/artisans" className="inline-flex h-10 shrink-0 items-center px-2 text-sm font-semibold text-ink underline-offset-4 hover:underline sm:hidden">
              All trades
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-center border-t border-line bg-sand/50 p-5 sm:p-6 lg:border-l lg:border-t-0">
          <p className="text-[15px] font-extrabold">Are you an artisan?</p>
          <p className="mt-0.5 text-sm text-muted">Get booked by customers near you. Show your work, get reviews, and climb the rankings in your town.</p>
          <Link
            href="/account/business?as=artisan"
            className="mt-4 inline-flex h-11 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3 sm:self-start"
          >
            Become an artisan
          </Link>
        </div>
      </div>
    </section>
  );
}
