import Image from "next/image";
import Link from "next/link";
import { ConditionBadge, ShieldCheck } from "@/components/ui/Badge";
import { isProperty } from "@/lib/mock/categories";
import { formatNaira, timeAgo } from "@/lib/format";
import { listingHref } from "@/lib/listing-url";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BusinessBadge } from "@/components/shop/BusinessBadge";
import { SaveButton } from "./SaveButton";

export { listingHref };

function PhotoPlaceholder() {
  return (
    <div className="flex h-full w-full items-center justify-center text-line-strong">
      <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <circle cx="9" cy="10" r="1.75" />
        <path d="m21 16-5-5-9 8" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M3 7.25A1.75 1.75 0 0 1 4.75 5.5h1.5l1.25-1.75h5L13.75 5.5h1.5A1.75 1.75 0 0 1 17 7.25v7A1.75 1.75 0 0 1 15.25 16H4.75A1.75 1.75 0 0 1 3 14.25v-7Z" strokeLinejoin="round" />
      <circle cx="10" cy="10.5" r="2.75" />
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-amber-500" fill="currentColor" aria-hidden>
      <path d="m10 1.75 2.47 5.2 5.7.68-4.2 3.92 1.1 5.63L10 14.4l-5.07 2.78 1.1-5.63-4.2-3.92 5.7-.68L10 1.75Z" />
    </svg>
  );
}

export function ListingCard({ listing, priority = false, className }: { listing: ListingSummary; priority?: boolean; className?: string }) {
  const { seller } = listing;
  const shop = listing.shop ?? null;

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-xl border border-line bg-card p-1.5 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 sm:rounded-[var(--radius-card)] sm:p-2.5 sm:hover:-translate-y-0.5 sm:hover:shadow-[var(--shadow-lift)]",
        className,
      )}
    >
      {/* Photo */}
      {/* Square on phones (two per row), wider on bigger screens */}
      <div className="relative aspect-square overflow-hidden rounded-lg bg-sand sm:aspect-[4/3] sm:rounded-xl">
        {listing.photo ? (
          <Image
            src={listing.photo.url}
            alt=""
            fill
            priority={priority}
            unoptimized={/^(blob|data):/.test(listing.photo.url)}
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <PhotoPlaceholder />
        )}

        {seller.isVerified || listing.isBoosted || shop ? (
          <div className="absolute left-1.5 top-1.5 flex flex-col items-start gap-1 sm:left-2 sm:top-2">
            {seller.isVerified ? (
              <span
                title="Verified seller"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white shadow-[0_2px_8px_-2px_rgb(0_0_0/0.4)] ring-2 ring-white/90 sm:h-8 sm:w-8"
              >
                <ShieldCheck className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" tick="var(--color-brand-500)" />
                <span className="sr-only">Verified seller</span>
              </span>
            ) : null}
            {shop ? <BusinessBadge size="sm" className="shadow-[0_2px_8px_-2px_rgb(0_0_0/0.4)] ring-2 ring-white/90 sm:px-2 sm:py-0.5 sm:text-[11px]" /> : null}
            {listing.isBoosted ? (
              <span className="rounded-md bg-ink/85 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
                Sponsored
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="absolute inset-x-1.5 bottom-1.5 flex items-end justify-between gap-2 sm:inset-x-2 sm:bottom-2">
          <span className="hidden items-center gap-1 rounded-md bg-ink/70 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm sm:inline-flex">
            <CameraIcon />
            {listing.photoCount}
          </span>
          {listing.canBuyNow ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-ink sm:text-[11px]">
              <ShieldCheck className="h-3 w-3" />
              Buy now
            </span>
          ) : null}
        </div>
      </div>

      {/* Save sits above the stretched link so it stays clickable */}
      <SaveButton listingId={listing.id} initialSaved={listing.isSaved} className="absolute right-3 top-3 z-10 h-8 w-8 sm:right-4 sm:top-4 sm:h-9 sm:w-9" />

      {/* Details */}
      <div className="flex flex-1 flex-col px-0.5 pb-0.5 pt-2 sm:px-1 sm:pb-1 sm:pt-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-extrabold tracking-[-0.01em] sm:text-lg">{formatNaira(listing.price)}</span>
          {listing.priceUnit ? <span className="text-xs font-medium text-muted">/ {listing.priceUnit}</span> : null}
          {listing.isNegotiable ? <span className="hidden text-xs font-medium text-subtle sm:inline">Negotiable</span> : null}
        </div>

        <h3 className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-ink-3 sm:mt-1 sm:text-[15px]">
          <Link href={listingHref(listing)} className="after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>

        {listing.totalCost && listing.totalCost > listing.price ? <p className="mt-1 text-[11px] text-muted sm:text-xs">{formatNaira(listing.totalCost)} to move in</p> : null}

        <div className="mt-2 hidden flex-wrap items-center gap-1.5 sm:flex">
          {isProperty(listing.category.slug) ? null : <ConditionBadge condition={listing.condition} label={listing.conditionLabel} />}
          {listing.highlights.slice(0, 2).map((h) => (
            <span key={h} className="rounded-md bg-sand px-2 py-0.5 text-xs text-muted">
              {h}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-1.5 sm:pt-3">
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted sm:border-t sm:border-line sm:pt-2.5 sm:text-xs">
            <span className="truncate">
              {listing.location.city}
              <span className="hidden sm:inline">, {listing.location.state}</span>
            </span>
            <span className="hidden shrink-0 sm:inline">{timeAgo(listing.publishedAt)}</span>
          </div>
          <div className="mt-1.5 hidden items-center justify-between gap-2 text-xs sm:flex">
            <span className="flex min-w-0 items-center gap-1 font-medium text-ink-3">
              {/* Above the card's own link, so tapping the name opens the seller instead of the ad. */}
              <Link
                href={shop ? `/shops/${shop.slug}` : `/u/${seller.id}`}
                className="relative z-10 truncate underline-offset-2 hover:text-ink hover:underline"
              >
                {shop ? shop.name : seller.name}
              </Link>
              {seller.isVerified ? (
                <span className="shrink-0 text-brand-500" title="Verified seller">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="sr-only">Verified seller</span>
                </span>
              ) : null}
            </span>
            {seller.ratingCount > 0 ? (
              <span className="flex shrink-0 items-center gap-0.5 text-muted">
                <Star />
                {seller.ratingAvg.toFixed(1)}
                <span>({seller.ratingCount})</span>
              </span>
            ) : (
              <span className="shrink-0 text-subtle">New seller</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-card p-1.5 sm:rounded-[var(--radius-card)] sm:p-2.5" aria-hidden>
      <div className="skeleton aspect-square rounded-lg sm:aspect-[4/3] sm:rounded-xl" />
      <div className="px-1 pt-3">
        <div className="skeleton h-5 w-2/5 rounded-md" />
        <div className="skeleton mt-2 h-4 w-full rounded-md" />
        <div className="skeleton mt-1.5 h-4 w-3/4 rounded-md" />
        <div className="skeleton mt-4 h-3 w-full rounded-md" />
      </div>
    </div>
  );
}

export function ListingGrid({ listings, className }: { listings: ListingSummary[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4", className)}>
      {listings.map((l, i) => (
        <ListingCard key={l.id} listing={l} priority={i < 4} />
      ))}
    </div>
  );
}

export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </div>
  );
}
