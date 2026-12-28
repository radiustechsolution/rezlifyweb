import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Gallery } from "@/components/item/Gallery";
import { TrackInterest } from "@/components/home/TrackInterest";
import { SponsoredStrip } from "@/components/listing/Sponsored";
import { isProperty } from "@/lib/mock/categories";
import { FEE_FIELDS, FEE_LABELS } from "@/lib/property-fields";
import { ContactButtons } from "@/components/item/ContactButtons";
import { ItemActions } from "@/components/item/ItemActions";
import { SizePicker } from "@/components/item/SizePicker";
import { SellerCard } from "@/components/item/SellerCard";
import { ListingGrid } from "@/components/listing/ListingCard";
import { ConditionBadge, ShieldCheck } from "@/components/ui/Badge";
import { LoadError } from "@/components/ui/LoadError";
import { formatNaira, timeAgo } from "@/lib/format";
import { idFromSlugId, listingHref } from "@/lib/listing-url";
import { getListing } from "@/lib/server/listings";
import { adminUrl, site } from "@/lib/site";
import type { ListingCondition, ListingDetail } from "@/lib/types";

type Props = { params: Promise<{ slugId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slugId } = await params;
  const page = await getListing(idFromSlugId(slugId));
  if (page === "missing") return { title: "Item not found" };
  if (!page) return { title: "Item" };
  const { listing } = page;

  const price = formatNaira(listing.price);
  const description = `${price} · ${listing.location.city}, ${listing.location.state}. ${listing.description.slice(0, 140)}`;
  // A JPEG made by the API: WhatsApp, Facebook and X can't show WebP previews.
  const shareImage = {
    url: `${site.apiUrl}/listings/${listing.id}/share.jpg`,
    width: 1200,
    height: 630,
    alt: listing.title,
  };
  const shareTitle = `${listing.title} · ${price}`;
  return {
    title: `${listing.title} for ${price}`,
    description,
    alternates: { canonical: listingHref(listing) },
    robots:
      listing.status === "active" ? undefined : { index: false, follow: false },
    openGraph: {
      title: shareTitle,
      description,
      type: "website",
      url: listingHref(listing),
      siteName: site.name,
      images: listing.photos[0] ? [shareImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: listing.photos[0] ? [shareImage.url] : undefined,
    },
  };
}

const schemaCondition: Record<ListingCondition, string> = {
  brand_new: "https://schema.org/NewCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
  foreign_used: "https://schema.org/UsedCondition",
  nigerian_used: "https://schema.org/UsedCondition",
  faulty: "https://schema.org/DamagedCondition",
};

/** Google product data, so ads can show price and availability in search results. */
function productJsonLd(listing: ListingDetail) {
  const url = `${site.url.replace(/\/$/, "")}${listingHref(listing)}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description.slice(0, 5000),
    image: listing.photos.map((p) => p.url),
    sku: listing.id,
    category: listing.category.name,
    ...(listing.brand
      ? { brand: { "@type": "Brand", name: listing.brand } }
      : {}),
    offers: {
      "@type": "Offer",
      url,
      price: (listing.price / 100).toFixed(2),
      priceCurrency: "NGN",
      itemCondition: schemaCondition[listing.condition],
      availability:
        listing.status === "sold"
          ? "https://schema.org/SoldOut"
          : "https://schema.org/InStock",
      areaServed: { "@type": "State", name: listing.location.state },
      seller: {
        "@type": "Person",
        name: listing.seller.name,
        url: `${site.url.replace(/\/$/, "")}/u/${listing.seller.id}`,
      },
    },
  };
}

const safetyTips = [
  "Use Buy now where available. Your money is held until you confirm the item.",
  `Never send money before seeing the item, and never pay outside ${site.name}.`,
  "Meet in a busy public place and check the item properly before paying.",
  "For phones, check that iCloud or Google account is signed out and the IMEI matches.",
];

const propertyTips = [
  "Don't pay any fee before you have seen the property inside.",
  "Confirm who owns it, and ask an agent to show their link to the owner.",
  "Get a written agreement and a receipt for every payment.",
  `${site.name} doesn't take payment for property.`,
];

const vehicleTips = [
  "Don't pay before you see it. Test drive a vehicle and take a mechanic along.",
  "Check the papers and the chassis number. For parts, confirm the part number.",
  "Meet in a busy public place, in daylight.",
  `${site.name} doesn't take payment for vehicles or parts.`,
];

const deliveryLabels = {
  meetup: "Meet in person",
  seller_delivery: "Seller can deliver",
} as const;

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
        {n}
      </span>
      <span className="text-sm leading-snug">
        <span className="font-semibold text-ink">{title}</span>
        <span className="block text-xs text-muted">{body}</span>
      </span>
    </li>
  );
}

export default async function ItemPage({ params }: Props) {
  const { slugId } = await params;
  const page = await getListing(idFromSlugId(slugId));

  if (page === "missing") notFound();
  if (!page) {
    return (
      <div className="container-x py-10">
        <LoadError
          title="We couldn't load this item"
          retryHref={`/item/${slugId}`}
        />
      </div>
    );
  }

  const { listing, similar, isOwner, isStaffPreview } = page;

  // Old or shortened links go to the proper address (e.g. after the seller edits the title).
  if (`${listing.slug}-${listing.id}` !== slugId)
    permanentRedirect(listingHref(listing));

  const staffStatus: Record<string, string> = {
    pending_review: "waiting for review",
    rejected: "rejected",
    paused: "paused by the seller",
    removed: "taken down",
  };

  const statusNote = isStaffPreview
    ? `Moderator preview: this ad is ${staffStatus[listing.status] ?? listing.status.replace(/_/g, " ")}. Buyers can't see it.`
    : listing.status === "sold"
      ? "This item has been sold."
      : listing.isPastBestBefore
        ? isOwner
          ? "This food is past its best-before date, so buyers can't see or buy it. Post fresh stock with a new date."
          : "This food is past its best-before date, so it can't be bought on Rezlify."
        : isOwner && listing.status === "pending_review"
          ? "Only you can see this ad. It goes live once our team reviews it, usually within a few hours."
          : isOwner && listing.status === "paused"
            ? "This ad is paused. Buyers can't see it until you reactivate it from My ads."
            : isOwner && listing.status === "rejected"
              ? "This ad wasn't approved. Check My ads for the reason."
              : null;

  return (
    <div className="container-x pb-28 pt-5 sm:pt-6 lg:pb-12">
      {listing.status === "active" || listing.status === "sold" ? (
        <script
          type="application/ld+json"
          // "<" is escaped so nothing in a seller's text can break out of the script tag.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd(listing)).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />
      ) : null}
      {!isOwner ? (
        <TrackInterest category={listing.category.slug} view={listing.id} />
      ) : null}
      {statusNote ? (
        <div className="mb-4 rounded-2xl border border-line bg-sand px-4 py-3 text-sm font-medium text-ink-3">
          {statusNote}
        </div>
      ) : null}

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link
              href={`/search?category=${listing.category.slug}`}
              className="hover:text-ink"
            >
              {listing.category.name}
            </Link>
          </li>
          <li aria-hidden className="hidden sm:block">
            /
          </li>
          <li
            className="hidden max-w-[40ch] truncate text-ink-3 sm:block"
            aria-current="page"
          >
            {listing.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        {/* Gallery */}
        <div className="lg:col-start-1 lg:row-start-1">
          <Gallery photos={listing.photos} title={listing.title} />
        </div>

        {/* Buying panel + seller (stays in view on desktop) */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              {isProperty(listing.category.slug) ? null : (
                <ConditionBadge
                  condition={listing.condition}
                  label={listing.conditionLabel}
                />
              )}
              {listing.isBoosted ? (
                <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  Sponsored
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 text-xl font-bold leading-snug tracking-[-0.01em] sm:text-2xl">
              {listing.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5">
              <span className="text-3xl font-extrabold tracking-[-0.02em]">
                {formatNaira(listing.price)}
              </span>
              {listing.priceUnit ? <span className="text-sm font-semibold text-muted">per {listing.priceUnit}</span> : null}
              {listing.isNegotiable ? (
                <span className="text-sm font-medium text-subtle">
                  Negotiable
                </span>
              ) : null}
            </div>

            <p className="mt-2 text-sm text-muted">
              {listing.location.city}, {listing.location.state} ·{" "}
              {timeAgo(listing.publishedAt)} · {listing.viewsCount} views
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {(isProperty(listing.category.slug) ? [] : listing.deliveryOptions).map((d) => (
                <span
                  key={d}
                  className="rounded-md bg-sand px-2 py-1 text-xs font-medium text-ink-3"
                >
                  {deliveryLabels[d]}
                </span>
              ))}
            </div>

            {isProperty(listing.category.slug) && listing.totalCost && listing.totalCost > listing.price ? (
              <dl className="mt-4 text-sm">
                {[
                  [listing.priceUnit === "year" ? "Rent (1 year)" : listing.priceUnit === "night" ? "Price (1 night)" : "Price", listing.price] as [string, number],
                  ...FEE_FIELDS.filter((k) => (listing.fees?.[k] ?? 0) > 0).map((k) => [FEE_LABELS[k], listing.fees![k]] as [string, number]),
                  [listing.category.slug === "house-sale" || listing.category.slug === "land" ? "Total to pay" : "Total to move in", listing.totalCost] as [string, number],
                ].map(([name, amount]) => (
                  <div key={name} className="flex justify-between border-b border-line py-1.5 last:font-bold">
                    <dt className="text-muted">{name}</dt>
                    <dd className="font-semibold">{formatNaira(amount)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {listing.sizes?.length && listing.status === "active" && !isStaffPreview && !isOwner ? (
              <SizePicker listingId={listing.id} sizes={listing.sizes} />
            ) : null}

            {listing.status === "active" && !isStaffPreview ? (
              <div className="mt-4 lg:hidden">
                <ItemActions
                kind={isProperty(listing.category.slug) ? "property" : listing.chatOnly ? "vehicle" : "item"}
                  listingId={listing.id}
                  title={listing.title}
                  price={listing.price}
                  canBuyNow={listing.canBuyNow}
                sized={!!listing.sizes?.length}
                  initialSaved={listing.isSaved}
                  isOwner={isOwner}
                  variant="share"
                />
              </div>
            ) : null}

            {isStaffPreview ? (
              <Link
                href={`${adminUrl}/ads`}
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3"
              >
                Back to Review ads
              </Link>
            ) : null}

            <div className={isStaffPreview ? "hidden" : "mt-5 hidden lg:block"}>
              <ItemActions
                kind={isProperty(listing.category.slug) ? "property" : listing.chatOnly ? "vehicle" : "item"}
                listingId={listing.id}
                title={listing.title}
                price={listing.price}
                canBuyNow={listing.canBuyNow}
                sized={!!listing.sizes?.length}
                initialSaved={listing.isSaved}
                isOwner={isOwner}
              />
            </div>

            {listing.chatOnly && !isOwner && !isStaffPreview && listing.status === "active" ? (
              <div className="mt-2.5">
                <ContactButtons listingId={listing.id} title={listing.title} seller={listing.seller} hasPhone={!!listing.hasPhone} />
              </div>
            ) : null}

            {listing.chatOnly ? (
              <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
                <p className="text-sm font-bold">{isProperty(listing.category.slug) ? "Don't pay before you see the property" : "Don't pay before you see it"}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {isProperty(listing.category.slug)
                    ? "Inspect it in person and confirm who owns it. Rezlify doesn't take payment for property."
                    : "Test a vehicle or check a part yourself, ideally with a mechanic. For vehicles, check the papers and chassis number. Rezlify doesn't take payment for vehicles or parts."}
                </p>
              </div>
            ) : listing.canBuyNow ? (
              <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-brand-500">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  How Buy now protects you
                </p>
                <ol className="mt-3 space-y-3">
                  <Step
                    n={1}
                    title={`You pay ${site.name}`}
                    body="The seller doesn't get the money yet."
                  />
                  <Step
                    n={2}
                    title="Seller delivers"
                    body="Check the item properly."
                  />
                  <Step
                    n={3}
                    title="You confirm, seller gets paid"
                    body="Something wrong? Open a dispute and we step in."
                  />
                </ol>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-brand-500">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  Meet before you pay
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Chat with the seller, meet in a busy public place and check
                  the item well. Only pay once it&apos;s in your hands.
                </p>
              </div>
            )}
          </section>

          <SellerCard seller={listing.seller} shop={listing.shop} tip={isProperty(listing.category.slug) ? "see the property in person before you pay anyone" : undefined} />
        </aside>

        {/* Details */}
        <div className="space-y-6 lg:col-start-1 lg:row-start-2">
          <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="text-lg font-extrabold tracking-[-0.01em]">
              Description
            </h2>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-3">
              {listing.description.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>

          {listing.specs.length ? (
            <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
              <h2 className="text-lg font-extrabold tracking-[-0.01em]">
                Details
              </h2>
              <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
                {listing.specs.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 border-b border-line py-3 text-sm"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="text-right font-semibold text-ink">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {listing.fits?.length ? (
            <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
              <h2 className="text-lg font-extrabold tracking-[-0.01em]">Fits</h2>
              <ul className="mt-3 space-y-1.5 text-sm">
                {listing.fits.map((f, i) => (
                  <li key={i} className="font-semibold">
                    {f.make} {f.model ?? "(any model)"}
                    <span className="font-normal text-muted"> {f.from && f.to ? `${f.from} to ${f.to}` : f.from ? `${f.from} and newer` : f.to ? `up to ${f.to}` : "any year"}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {listing.chatOnly && !isProperty(listing.category.slug) ? (
            <Link href="/parts" className="flex items-center justify-between rounded-[20px] border border-line bg-card p-5 text-sm font-bold shadow-[var(--shadow-card)] hover:border-ink/30">
              Find parts that fit your vehicle <span aria-hidden>→</span>
            </Link>
          ) : null}

          {/* Safety tips and reporting are for buyers, not the seller looking at their own ad. */}
          {!isOwner ? (
            <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
              <h2 className="text-lg font-extrabold tracking-[-0.01em]">
                Stay safe
              </h2>
              <ul className="mt-3 space-y-2.5">
                {(isProperty(listing.category.slug) ? propertyTips : listing.chatOnly ? vehicleTips : safetyTips).map((tip) => (
                  <li
                    key={tip}
                    className="flex gap-2.5 text-sm leading-relaxed text-ink-3"
                  >
                    <span className="mt-0.5 shrink-0 text-brand-500">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
              <Link
                href={`/report?listing=${listing.id}`}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-danger-600 underline-offset-4 hover:underline"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M4.5 17.5v-14M4.5 3.5h9l-1.75 3.5 1.75 3.5h-9" />
                </svg>
                Report this listing
              </Link>
            </section>
          ) : null}
        </div>
      </div>

      {!isStaffPreview ? <SponsoredStrip filter={{ category: listing.category.slug }} exclude={listing.id} /> : null}

      {/* Similar items */}
      {similar.length ? (
        <section className="mt-12">
          <h2 className="text-2xl font-extrabold tracking-[-0.02em]">
            Similar items
          </h2>
          <ListingGrid listings={similar} className="mt-5" />
        </section>
      ) : null}

      {/* Mobile action bar */}
      {!isStaffPreview ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="max-w-[38%] shrink-0">
              <p className="text-[11px] leading-tight text-muted">
                {listing.isNegotiable ? "Negotiable" : "Price"}
              </p>
              <p className="truncate text-[15px] font-extrabold leading-tight tabular-nums sm:text-base">
                {formatNaira(listing.price)}
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <ItemActions
                kind={isProperty(listing.category.slug) ? "property" : listing.chatOnly ? "vehicle" : "item"}
                listingId={listing.id}
                title={listing.title}
                price={listing.price}
                canBuyNow={listing.canBuyNow}
                sized={!!listing.sizes?.length}
                initialSaved={listing.isSaved}
                isOwner={isOwner}
                variant="bar"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
