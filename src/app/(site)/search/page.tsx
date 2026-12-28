import type { Metadata } from "next";
import Link from "next/link";
import { TrackInterest } from "@/components/home/TrackInterest";
import { ListingGrid } from "@/components/listing/ListingCard";
import { SponsoredGrid } from "@/components/listing/Sponsored";
import { FiltersPanel } from "@/components/search/FiltersPanel";
import { MobileFilters } from "@/components/search/MobileFilters";
import { Pagination } from "@/components/search/Pagination";
import { SortSelect } from "@/components/search/SortSelect";
import { LoadError } from "@/components/ui/LoadError";
import { homeFeed, searchListings } from "@/lib/server/listings";
import type { ListingSummary } from "@/lib/types";
import {
  FILTER_KEYS,
  filterLabel,
  findCategory,
  parseFilters,
  parseSpecFilters,
  toQueryString,
  type SearchFilters,
} from "@/lib/search-params";
import { site } from "@/lib/site";
import { specFilterLabel } from "@/lib/mock/category-fields";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function headingFor(filters: SearchFilters) {
  if (filters.q) return `Results for “${filters.q}”`;
  return findCategory(filters.category)?.name ?? "All items";
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const category = findCategory(filters.category);

  // A plain category page (optionally paged) is a real page Google may index.
  // Any other filter combination isn't, so Google doesn't crawl millions of near-copies.
  const onlyCategory =
    Boolean(category) && FILTER_KEYS.every((k) => k === "category" || !filters[k]) && Object.keys(parseSpecFilters(raw)).length === 0;
  if (category && onlyCategory) {
    const pageNo = Number(typeof raw.page === "string" ? raw.page : "1") || 1;
    const title = `${category.name} for sale in Nigeria`;
    const description = `Buy and sell ${category.name.toLowerCase()} across Nigeria on ${site.name}. Verified sellers, and with Buy now your money is held until you confirm the item.`;
    const canonical = `/search?category=${category.slug}${pageNo > 1 ? `&page=${pageNo}` : ""}`;
    return {
      title: pageNo > 1 ? `${title} (page ${pageNo})` : title,
      description,
      alternates: { canonical },
      openGraph: { title, description, url: canonical },
    };
  }

  return {
    title: filters.q ? `${filters.q} for sale` : (category?.name ?? "Search"),
    robots: { index: false, follow: true },
  };
}

const popular = ["iPhone", "Laptop", "Inverter", "PS5", "Textbooks", "Generator"];

function EmptyState({ hasFilters, q }: { hasFilters: boolean; q?: string }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-10 text-center sm:py-12">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sand text-subtle">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5M8 10.5h5" />
        </svg>
      </span>
      <h2 className="mt-5 text-lg font-extrabold tracking-[-0.01em]">
        {q && !hasFilters ? <>No &ldquo;{q}&rdquo; on {site.name} yet</> : "Nothing matches yet"}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted">
        {hasFilters
          ? "Try removing a filter or widening your price range."
          : "Nobody is selling this right now. Check the spelling, try a shorter word, or look at what's available below."}
      </p>
      {hasFilters ? (
        <Link
          href={`/search${toQueryString({ q })}`}
          className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
        >
          Clear filters
        </Link>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {popular.map((term) => (
          <Link
            key={term}
            href={`/search?q=${encodeURIComponent(term)}`}
            className="rounded-full border border-line bg-card px-3 py-1 text-sm text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
          >
            {term}
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * When a search finds nothing, something to look at instead, closest match first:
 *   1. the same words without the filters
 *   2. one of the words on its own ("iphone 17 pro max" → "iphone")
 *   3. the same category with no other filters
 *   4. ads picked from this visitor's interests, then the newest
 */
async function alternativesFor(filters: SearchFilters, hadDetails = false): Promise<{ title: string; href: string; listings: ListingSummary[] } | null> {
  const LIMIT = 12;
  const q = filters.q?.trim();
  const hasOtherFilters = hadDetails || FILTER_KEYS.some((k) => k !== "q" && k !== "sort" && filters[k]);

  if (q && hasOtherFilters) {
    const r = await searchListings({ q });
    if (r?.results.length) return { title: `“${q}” without your filters`, href: `/search${toQueryString({ q })}`, listings: r.results.slice(0, LIMIT) };
  }

  if (q) {
    const words = [...new Set(q.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !/^\d+$/.test(w)))]
      .sort((a, b) => b.length - a.length)
      .slice(0, 3);
    if (words.length > 1 || (words.length === 1 && words[0] !== q.toLowerCase())) {
      for (const word of words) {
        const r = await searchListings({ q: word });
        if (r?.results.length) return { title: `Related to “${word}”`, href: `/search${toQueryString({ q: word })}`, listings: r.results.slice(0, LIMIT) };
      }
    }
  }

  const category = findCategory(filters.category);
  if (category) {
    const r = await searchListings({ category: category.slug });
    if (r?.results.length) return { title: `More in ${category.name}`, href: `/search${toQueryString({ category: category.slug })}`, listings: r.results.slice(0, LIMIT) };
  }

  const feed = await homeFeed();
  const picks = feed ? [...feed.forYou, ...feed.fresh].slice(0, LIMIT) : [];
  return picks.length ? { title: "Available on Rezlify right now", href: "/search", listings: picks } : null;
}

function pageFrom(raw: string | string[] | undefined) {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 1 ? n : 1;
}

export default async function SearchPage({ searchParams }: Props) {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const specs = parseSpecFilters(raw);
  const data = await searchListings(filters, pageFrom(raw.page), specs);
  const results = data?.results ?? [];
  const total = data?.total ?? 0;
  // Nothing found: show other available ads under the message.
  const alternatives = data && results.length === 0 ? await alternativesFor(filters, Object.keys(specs).length > 0) : null;

  const pageHref = (n: number) => {
    const qs = toQueryString(filters, specs);
    if (n <= 1) return `/search${qs}`;
    return `/search${qs ? `${qs}&` : "?"}page=${n}`;
  };

  const active = FILTER_KEYS.filter((k) => k !== "sort" && filters[k]) as (keyof SearchFilters)[];
  const removeHref = (key: keyof SearchFilters) => {
    const next: SearchFilters = { ...filters, [key]: undefined };
    if (key === "category") next.brand = undefined;
    // Details belong to the category, so they go with it.
    return `/search${toQueryString(next, key === "category" ? {} : specs)}`;
  };
  const removeSpecHref = (key: string) => {
    const rest = Object.fromEntries(Object.entries(specs).filter(([k]) => k !== key));
    return `/search${toQueryString(filters, rest)}`;
  };

  return (
    <div className="container-x py-6 sm:py-8">
      <TrackInterest search={filters.q} category={filters.category} />
      <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8">
        {/* Desktop filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)]">
            <FiltersPanel />
          </div>
        </aside>

        <div className="min-w-0">
          {/* Results header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{headingFor(filters)}</h1>
              <p className="mt-1 text-sm text-muted">
                {data ? `${total.toLocaleString("en-NG")} ${total === 1 ? "item" : "items"} found` : "\u00a0"}
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <MobileFilters total={total} />
              <SortSelect className="flex-1 sm:w-56 sm:flex-none" />
            </div>
          </div>

          {/* Came from a photo search: say what we looked for */}
          {typeof raw.photo === "string" && raw.photo ? (
            <p className="mt-4 flex items-center gap-2 rounded-2xl bg-sand px-4 py-3 text-sm text-ink-3">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
                <circle cx="12" cy="12.5" r="3.5" />
              </svg>
              <span>
                From your photo: <span className="font-semibold text-ink">{raw.photo.slice(0, 60)}</span>. Change the filters to see more.
              </span>
            </p>
          ) : null}

          {/* Active filters */}
          {active.length || Object.keys(specs).length ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {active.map((key) => (
                <Link
                  key={key}
                  href={removeHref(key)}
                  scroll={false}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-card py-1 pl-3 pr-2 text-sm text-ink-3 transition-colors hover:border-ink/30"
                >
                  {filterLabel(key, filters[key]!)}
                  <span className="flex h-5 w-5 items-center justify-center rounded-full text-subtle transition-colors group-hover:bg-sand group-hover:text-ink">
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                    <span className="sr-only">Remove filter</span>
                  </span>
                </Link>
              ))}
              {Object.entries(specs).map(([key, value]) => (
                <Link
                  key={`f_${key}`}
                  href={removeSpecHref(key)}
                  scroll={false}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-card py-1 pl-3 pr-2 text-sm text-ink-3 transition-colors hover:border-ink/30"
                >
                  {specFilterLabel(filters.category, key, value)}
                  <span className="flex h-5 w-5 items-center justify-center rounded-full text-subtle transition-colors group-hover:bg-sand group-hover:text-ink">
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                    <span className="sr-only">Remove filter</span>
                  </span>
                </Link>
              ))}
              {active.length + Object.keys(specs).length > 1 ? (
                <Link
                  href={`/search${toQueryString({ q: filters.q })}`}
                  scroll={false}
                  className="px-1 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                >
                  Clear all
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6">
            {data === null ? (
              <LoadError retryHref={pageHref(pageFrom(raw.page))} />
            ) : results.length ? (
              <>
                <SponsoredGrid listings={results} atTop filter={{ category: filters.category, q: filters.q }} className="md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3" />
                <Pagination page={data.page} lastPage={data.lastPage} hrefFor={pageHref} className="mt-8" />
              </>
            ) : (
              <>
                <EmptyState hasFilters={active.some((k) => k !== "q") || Object.keys(specs).length > 0} q={filters.q} />
                {alternatives ? (
                  <section className="mt-8">
                    <div className="flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">You might like</p>
                        <h2 className="mt-1 truncate text-xl font-extrabold tracking-[-0.02em]">{alternatives.title}</h2>
                      </div>
                      <Link href={alternatives.href} className="shrink-0 text-sm font-semibold text-ink underline-offset-4 hover:underline">
                        See all
                      </Link>
                    </div>
                    <ListingGrid listings={alternatives.listings} className="mt-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3" />
                  </section>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
