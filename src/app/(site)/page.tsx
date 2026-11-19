import Link from "next/link";
import { BookArtisan } from "@/components/home/BookArtisan";
import { Discover } from "@/components/home/Discover";
import { ResetForYou } from "@/components/home/ResetForYou";
import { ListingGrid } from "@/components/listing/ListingCard";
import { LoadError } from "@/components/ui/LoadError";
import { homeFeed } from "@/lib/server/listings";

function SectionHead({ title, hint, action }: { title: string; hint: string; action: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] sm:text-3xl">{title}</h2>
        <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">{hint}</p>
      </div>
      {action}
    </div>
  );
}

/** How many ads show before the artisans band. */
const ARTISANS_AFTER = 12;

const seeAll = (
  <Link href="/search" className="shrink-0 text-sm font-semibold text-ink underline-offset-4 hover:underline">
    See all
  </Link>
);

export default async function HomePage() {
  // Up to 30 picked from what this visitor searches for, then the newest ads (50 in all).
  const feed = await homeFeed();
  // The artisans band sits after the first few ads (items come first), in whichever list starts the page.
  const artisansIn = feed?.forYou.length ? "forYou" : feed?.fresh.length ? "fresh" : null;

  return (
    <>
      <Discover />

      <section className="container-x pb-8 pt-6 sm:pb-16 sm:pt-12">
        {feed === null ? (
          <>
            <SectionHead title="Fresh listings" hint="Just posted by sellers across Nigeria." action={seeAll} />
            <div className="mt-6">
              <LoadError title="We couldn't load listings" retryHref="/" />
            </div>
          </>
        ) : feed.forYou.length + feed.fresh.length === 0 ? (
          <>
            <SectionHead title="Fresh listings" hint="Just posted by sellers across Nigeria." action={seeAll} />
            <div className="mt-6 rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-14 text-center">
              <h3 className="text-lg font-extrabold tracking-[-0.01em]">No ads yet</h3>
              <p className="mt-1.5 text-sm text-muted">Be the first to sell something here.</p>
              <Link
                href="/sell"
                className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
              >
                Post an ad
              </Link>
            </div>
          </>
        ) : (
          <>
            {feed.forYou.length ? (
              <div className="mb-10 sm:mb-14">
                <SectionHead title="Picked for you" hint="Based on what you've been searching for." action={<ResetForYou />} />
                <ListingGrid listings={feed.forYou.slice(0, ARTISANS_AFTER)} className="mt-4 sm:mt-6" />
                {artisansIn === "forYou" ? <BookArtisan className="my-8 sm:my-12" /> : null}
                {feed.forYou.length > ARTISANS_AFTER ? <ListingGrid listings={feed.forYou.slice(ARTISANS_AFTER)} /> : null}
              </div>
            ) : null}

            {feed.fresh.length ? (
              <>
                <SectionHead
                  title={feed.forYou.length ? "More fresh listings" : "Fresh listings"}
                  hint="Just posted by sellers across Nigeria."
                  action={seeAll}
                />
                <ListingGrid listings={feed.fresh.slice(0, ARTISANS_AFTER)} className="mt-4 sm:mt-6" />
                {artisansIn === "fresh" ? <BookArtisan className="my-8 sm:my-12" /> : null}
                {feed.fresh.length > ARTISANS_AFTER ? <ListingGrid listings={feed.fresh.slice(ARTISANS_AFTER)} /> : null}
              </>
            ) : null}

            <div className="mt-8 flex justify-center">
              <Link
                href="/search"
                className="inline-flex h-12 items-center rounded-[10px] border border-line-strong bg-card px-6 text-[15px] font-semibold transition-colors hover:border-ink/30"
              >
                Browse all ads
              </Link>
            </div>
          </>
        )}
      </section>
    </>
  );
}
