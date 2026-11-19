import Link from "next/link";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { findTrade } from "@/lib/trades";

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
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line-strong bg-card pl-1.5 pr-4 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
                >
                  <TradeIcon trade={slug} group={trade.group.slug} size="sm" className="!h-7 !w-7 !rounded-full" />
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
