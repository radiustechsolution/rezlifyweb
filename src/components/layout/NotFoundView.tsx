import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { SearchBar } from "@/components/layout/SearchBar";
import { rootCategories } from "@/lib/mock/categories";

/** The "page not found" screen, in Rezlify's look, with ways to carry on shopping. */
export function NotFoundView({
  title = "We couldn't find that page",
  body = "The link may be broken, or the page may have been moved or removed.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <div className="container-x py-10 sm:py-16">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-[24px] border border-line bg-card shadow-[var(--shadow-card)]">
          <LogoMark className="h-11 w-11" title="" />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-subtle">Error 404</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{body}</p>

        <SearchBar id="not-found-search" className="mt-7" />

        <div className="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link href="/" className="inline-flex h-12 items-center justify-center rounded-[10px] bg-ink px-6 text-[15px] font-semibold text-white transition-colors hover:bg-ink-3">
            Go to home
          </Link>
          <Link
            href="/categories"
            className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong bg-card px-6 text-[15px] font-semibold transition-colors hover:bg-paper"
          >
            Browse categories
          </Link>
        </div>

        <div className="mt-10 w-full">
          <p className="text-sm font-semibold text-ink-3">Popular on Rezlify</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {rootCategories.slice(0, 8).map((c) => (
              <Link
                key={c.slug}
                href={`/search?category=${c.slug}`}
                className="rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
