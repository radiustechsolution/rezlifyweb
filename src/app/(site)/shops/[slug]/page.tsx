import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { ListingGrid } from "@/components/listing/ListingCard";
import { Pagination } from "@/components/search/Pagination";
import { BusinessBadge, CacBadge } from "@/components/shop/BusinessBadge";
import { ShopGallery } from "@/components/shop/ShopGallery";
import { ShopShare } from "@/components/shop/ShopShare";
import { ShieldCheck } from "@/components/ui/Badge";
import { LoadError } from "@/components/ui/LoadError";
import {
  coverOf,
  directionsLink,
  getShopPage,
  type ShopPage,
  type ShopProfile,
} from "@/lib/server/shops";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Star, Trophy } from "@/components/artisans/Star";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { ordinal } from "@/lib/artisans";
import { slugify } from "@/lib/mock/locations";
import { AllReviewsButton } from "@/components/reviews/AllReviewsButton";
import { Stars } from "@/components/reviews/Stars";
import { timeAgo } from "@/lib/format";
import { modeShort } from "@/lib/trades";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
};

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Lowest price" },
  { id: "price_desc", label: "Highest price" },
  { id: "popular", label: "Most viewed" },
] as const;

const monthYear = new Intl.DateTimeFormat("en-NG", {
  month: "long",
  year: "numeric",
});

function readQuery(sp: { page?: string; sort?: string }) {
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const sort = SORTS.some((s) => s.id === sp.sort)
    ? (sp.sort as string)
    : "newest";
  return { page, sort };
}

function where(shop: ShopProfile) {
  return [shop.city, shop.state].filter(Boolean).join(", ");
}

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const { page, sort } = readQuery(await searchParams);
  const data = await getShopPage(slug, page, sort);
  if (data === "missing") return { title: "Business not found" };
  if (!data) return { title: "Business" };

  const { shop } = data;
  const cover = coverOf(shop);
  const place = where(shop);
  const description =
    shop.description?.slice(0, 155) ??
    `${shop.name}${place ? ` in ${place}` : ""}. ${shop.activeListings} items for sale on ${site.name}.`;

  return {
    title: `${shop.name}${place ? ` · ${place}` : ""}`,
    description,
    alternates: { canonical: `/shops/${shop.slug}` },
    openGraph: {
      title: `${shop.name} on ${site.name}`,
      description,
      url: `/shops/${shop.slug}`,
      images: cover ? [{ url: cover.url }] : undefined,
    },
  };
}

function Icon({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

const pinPath = (
  <>
    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </>
);

/** A small OpenStreetMap view around the pin (free, no key needed). */
function MapPreview({
  lat,
  lng,
  name,
}: {
  lat: number;
  lng: number;
  name: string;
}) {
  const dLng = 0.006;
  const dLat = 0.004;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - dLng},${lat - dLat},${lng + dLng},${lat + dLat}&layer=mapnik&marker=${lat},${lng}`;
  return (
    <iframe
      title={`Map showing where ${name} is`}
      src={src}
      loading="lazy"
      className="h-48 w-full border-0"
      referrerPolicy="no-referrer"
    />
  );
}

const dayMonth = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function OwnerBar({ notice }: { notice: ShopPage["ownerNotice"] }) {
  const warn = notice?.adsHidden
    ? {
        tone: "border-danger-500/30 bg-danger-50",
        text: "Buyers can't see this page or your ads right now. Renew your business account to show them again.",
      }
    : notice?.state === "grace"
      ? {
          tone: "border-amber-500/40 bg-amber-500/10",
          text: "Your business account has ended. Renew soon, or your ads will be hidden from buyers.",
        }
      : notice?.state === "ending" && notice.endsAt
        ? {
            tone: "border-amber-500/40 bg-amber-500/10",
            text: `Your business account ends on ${dayMonth.format(new Date(notice.endsAt))}. Renew to keep it going.`,
          }
        : null;

  return (
    <div className="mt-4">
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border px-4 py-3 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between",
          warn?.tone ?? "border-line bg-card",
        )}
      >
        <p className="text-sm">
          <span className="font-bold">This is your business page.</span>{" "}
          <span className="text-ink-3">
            {warn ? warn.text : "This is what buyers see."}
          </span>
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          {/* Selling items and offering services can go together: a shoe shop that also mends shoes. */}
          {!warn && notice?.services !== "active" ? (
            <Link
              href="/account/business/services"
              className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3.5 text-xs font-semibold hover:bg-sand"
            >
              {notice?.services === "pending"
                ? "Services being checked"
                : "Become an artisan"}
            </Link>
          ) : null}
          <Link
            href="/account/ads"
            className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3.5 text-xs font-semibold hover:bg-sand"
          >
            Manage your ads
          </Link>
          <Link
            href={warn ? "/account/business" : "/account/business/edit"}
            className="inline-flex h-9 items-center rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white hover:bg-ink-3"
          >
            {warn ? "Renew" : "Edit page"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default async function ShopPageView({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page, sort } = readQuery(await searchParams);
  const data = await getShopPage(slug, page, sort);

  if (data === "missing") notFound();
  if (!data) {
    return (
      <div className="container-x py-10">
        <LoadError
          title="We couldn't load this business"
          retryHref={`/shops/${slug}`}
        />
      </div>
    );
  }

  const { shop, listings } = data;
  const cover = coverOf(shop);
  const storefront = shop.photos.find((p) => p.isStorefront) ?? cover;
  const place = where(shop);
  const pageUrl = `${site.url.replace(/\/$/, "")}/shops/${shop.slug}`;
  const hasPin = shop.latitude !== null && shop.longitude !== null;
  const directions = directionsLink(shop);

  const hrefFor = (p: number, s = sort) => {
    const q = new URLSearchParams();
    if (s !== "newest") q.set("sort", s);
    if (p > 1) q.set("page", String(p));
    const qs = q.toString();
    return `/shops/${shop.slug}${qs ? `?${qs}` : ""}#ads`;
  };

  // Lets Google show the business with its address and map pin.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: shop.name,
    url: pageUrl,
    description: shop.description ?? undefined,
    image: shop.photos.map((p) => p.url),
    address: {
      "@type": "PostalAddress",
      streetAddress: shop.address ?? undefined,
      addressLocality: shop.city ?? undefined,
      addressRegion: shop.state ?? undefined,
      addressCountry: "NG",
    },
    geo: hasPin
      ? {
          "@type": "GeoCoordinates",
          latitude: shop.latitude,
          longitude: shop.longitude,
        }
      : undefined,
    openingHours: shop.openingHours ?? undefined,
  };

  return (
    <div className="pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Cover: the shop's own photo, edge to edge */}
      <div className="relative h-[200px] overflow-hidden bg-ink sm:h-[300px] lg:h-[360px]">
        {cover ? (
          <Image
            src={cover.url}
            alt={`${shop.name}`}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : null}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
        />
      </div>

      <div className="container-x">
        {/* Who they are */}
        <section className="relative -mt-14 rounded-[24px] border border-line bg-card p-5 shadow-[0_24px_50px_-30px_rgb(11_15_14/0.35)] sm:-mt-20 sm:p-7 lg:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 items-start gap-4 sm:gap-5">
              <div className="relative -mt-12 h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand ring-4 ring-card sm:-mt-16 sm:h-28 sm:w-28">
                {storefront ? (
                  <Image
                    src={storefront.url}
                    alt=""
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-ink-3">
                    {shop.name.slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.02em] sm:text-[32px]">
                  {shop.name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <BusinessBadge />
                  {shop.isCacVerified ? <CacBadge /> : null}
                  {shop.awards?.length ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3C4] px-2.5 py-1 text-xs font-bold text-[#7A5A00]">
                      <Trophy className="h-3.5 w-3.5" />
                      {shop.awards[0].title}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  {place ? (
                    <span className="inline-flex items-center gap-1">
                      <Icon className="h-4 w-4">{pinPath}</Icon>
                      {place}
                    </span>
                  ) : null}
                  {shop.businessSince ? (
                    <span>
                      · On {site.name} since{" "}
                      {monthYear.format(new Date(shop.businessSince))}
                    </span>
                  ) : null}
                  {!shop.artisan || shop.activeListings > 0 ? (
                    <span>
                      · {shop.activeListings} item
                      {shop.activeListings === 1 ? "" : "s"} for sale
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Artisans: booking is the main thing to do here (not for the owner themselves). */}
              {shop.artisan && !data.isOwner ? (
                <Link
                  href={`/shops/${shop.slug}/book`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
                >
                  Book {shop.name.length > 18 ? "now" : shop.name}
                </Link>
              ) : null}
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  shop.artisan && !data.isOwner
                    ? "inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold transition-colors hover:border-ink/30"
                    : "inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
                }
              >
                <Icon className="h-4 w-4">
                  <path d="m3 11 18-8-8 18-2-8-8-2Z" />
                </Icon>
                Get directions
              </a>
              <ShopShare name={shop.name} url={pageUrl} />
            </div>
          </div>

          {shop.categories.length ? (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">
              {shop.categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/search?category=${c.slug}`}
                  className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-ink-3 transition-colors hover:bg-line"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          ) : null}
        </section>

        {/* Only the owner sees this: quick links to manage the business */}
        {data.isOwner ? <OwnerBar notice={data.ownerNotice} /> : null}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="min-w-0 space-y-10">
            {/* About */}
            {shop.description ? (
              <section>
                <h2 className="text-lg font-extrabold">About {shop.name}</h2>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-3">
                  {shop.description}
                </p>
              </section>
            ) : null}

            {/* Photos */}
            {shop.photos.length ? (
              <section>
                <h2 className="text-lg font-extrabold">Inside the shop</h2>
                <div className="mt-3">
                  <ShopGallery photos={shop.photos} name={shop.name} />
                </div>
              </section>
            ) : null}

            {/* Services: businesses can sell items, offer services, or both */}
            {shop.artisan ? (
              <section
                aria-labelledby="services-title"
                className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 id="services-title" className="text-lg font-extrabold">
                      Services
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Book them for a job. You don&apos;t pay anything until
                      they accept.
                    </p>
                  </div>
                  {!data.isOwner ? (
                    <Link
                      href={`/shops/${shop.slug}/book`}
                      className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
                    >
                      Book
                    </Link>
                  ) : null}
                </div>
                {shop.awards && shop.awards.length > 1 ? (
                  <ul className="mt-4 space-y-1.5">
                    {shop.awards.map((a) => (
                      <li key={`${a.level}-${a.period}-${a.title}`} className="flex items-center gap-2 text-sm font-semibold text-[#5C4400]">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF3C4] text-[#7A5A00]">
                          <Trophy className="h-3.5 w-3.5" />
                        </span>
                        {a.title}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {shop.ranking && shop.ranking.stars > 0 ? (
                  <ShopStanding ranking={shop.ranking} trade={shop.artisan.trade} state={shop.state} city={shop.city} />
                ) : null}
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[shop.artisan.trade, ...shop.artisan.extraTrades]
                    .filter((t) => t !== null)
                    .map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/artisans/${t.slug}`}
                          className="flex items-center gap-3 rounded-2xl border border-line px-3 py-2.5 transition-colors hover:border-ink/20"
                        >
                          <TradeIcon trade={t.slug} group={t.group} size="md" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold">
                              {t.name}
                            </span>
                            <span className="block truncate text-xs text-muted">
                              {t.groupName}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  {shop.artisan.modes.map((m) => (
                    <span
                      key={m}
                      className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-ink-3"
                    >
                      {m === "home" && shop.artisan?.travelKm
                        ? `${modeShort[m]} (up to ${shop.artisan.travelKm} km)`
                        : modeShort[m]}
                    </span>
                  ))}
                  {shop.artisan.yearsExperience ? (
                    <span className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-ink-3">
                      {shop.artisan.yearsExperience} year
                      {shop.artisan.yearsExperience === 1 ? "" : "s"} experience
                    </span>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* What customers said about the work */}
            {shop.artisan && shop.serviceReviews ? (
              <ServiceReviews shop={shop} reviews={shop.serviceReviews} />
            ) : null}

            {/* Ads (left out for artisans who don't sell anything, except for the owner) */}
            {!shop.artisan || data.total > 0 || data.isOwner ? (
              <section id="ads" className="scroll-mt-24">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <h2 className="text-lg font-extrabold">
                    {data.total} item{data.total === 1 ? "" : "s"} for sale
                  </h2>
                  {data.total > 1 ? (
                    <nav
                      className="flex gap-1.5 overflow-x-auto"
                      aria-label="Sort"
                    >
                      {SORTS.map((s) => (
                        <Link
                          key={s.id}
                          href={hrefFor(1, s.id)}
                          scroll={false}
                          aria-current={sort === s.id ? "true" : undefined}
                          className={cn(
                            "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-semibold transition-colors",
                            sort === s.id
                              ? "bg-ink text-white"
                              : "bg-card text-ink-3 ring-1 ring-line hover:text-ink",
                          )}
                        >
                          {s.label}
                        </Link>
                      ))}
                    </nav>
                  ) : null}
                </div>

                {listings.length ? (
                  <ListingGrid
                    listings={listings}
                    className="mt-4 lg:grid-cols-3"
                  />
                ) : (
                  <div className="mt-4 rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
                    <p className="font-bold">No items for sale right now</p>
                    <p className="mt-1 text-sm text-muted">
                      Check back soon, or visit the shop.
                    </p>
                  </div>
                )}
                <Pagination
                  page={data.page}
                  lastPage={data.lastPage}
                  hrefFor={(p) => hrefFor(p)}
                  className="mt-8"
                />
              </section>
            ) : null}
          </div>

          {/* Visit and contact */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
              {hasPin ? (
                <MapPreview
                  lat={shop.latitude as number}
                  lng={shop.longitude as number}
                  name={shop.name}
                />
              ) : null}
              <div className="p-5">
                <h2 className="font-extrabold">
                  {shop.artisan && shop.activeListings === 0
                    ? "Where to find them"
                    : "Visit the shop"}
                </h2>
                <dl className="mt-3 space-y-3 text-sm">
                  {shop.address ? (
                    <div className="flex gap-3">
                      <dt className="sr-only">Address</dt>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted">
                        {pinPath}
                      </Icon>
                      <dd className="text-ink-3">
                        {shop.address}
                        {place ? (
                          <span className="block text-muted">{place}</span>
                        ) : null}
                      </dd>
                    </div>
                  ) : null}
                  {shop.landmark ? (
                    <div className="flex gap-3">
                      <dt className="sr-only">Landmark</dt>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted">
                        <path d="M5 21V4h10l-1.5 3.5L15 11H5" />
                      </Icon>
                      <dd className="text-ink-3">{shop.landmark}</dd>
                    </div>
                  ) : null}
                  {shop.openingHours ? (
                    <div className="flex gap-3">
                      <dt className="sr-only">Opening hours</dt>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted">
                        <circle cx="12" cy="12" r="8.5" />
                        <path d="M12 7.5V12l3 2" />
                      </Icon>
                      <dd className="whitespace-pre-line text-ink-3">
                        {shop.openingHours}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <a
                  href={directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink-3"
                >
                  Get directions
                </a>
              </div>
            </section>

            <section className="rounded-[20px] border border-line bg-card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">
                Run by
              </p>
              <Link
                href={`/u/${shop.owner.id}`}
                className="group mt-3 flex items-center gap-3"
              >
                <ChatAvatar
                  name={shop.owner.name}
                  url={shop.owner.avatarUrl}
                  className="h-11 w-11 text-sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-bold underline-offset-2 group-hover:underline">
                    <span className="truncate">{shop.owner.name}</span>
                    {shop.owner.isVerified ? (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-brand-500" />
                    ) : null}
                  </span>
                  <span className="block text-xs text-muted">
                    {shop.owner.ratingCount > 0
                      ? `★ ${shop.owner.ratingAvg.toFixed(1)} from ${shop.owner.ratingCount} review${shop.owner.ratingCount === 1 ? "" : "s"}`
                      : "No reviews yet"}
                  </span>
                </span>
              </Link>
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs leading-relaxed text-brand-700">
                <ShieldCheck className="mt-px h-4 w-4 shrink-0" />
                This business was checked by the {site.name} team. Still, check
                items before you pay.
              </p>
            </section>

            {/* Owners can't report their own business. */}
            {data.isOwner ? null : (
              <Link
                href={`/report?user=${shop.owner.id}`}
                className="inline-flex items-center gap-2 px-1 text-sm font-semibold text-danger-600 underline-offset-4 hover:underline"
              >
                <Icon className="h-4 w-4">
                  <path d="M4.5 20v-16M4.5 4h11l-2 4 2 4h-11" />
                </Icon>
                Report this business
              </Link>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Stars, and where the artisan stands this month (only places in the top 10). */
function ShopStanding({
  ranking,
  trade,
  state,
  city,
}: {
  ranking: NonNullable<ShopProfile["ranking"]>;
  trade: { slug: string; name: string } | null;
  state: string | null;
  city: string | null;
}) {
  const top = ranking.places.filter((p) => p.rank <= 10);
  const href = (level: string) => {
    const q = new URLSearchParams({ level });
    if (level !== "nigeria" && state) q.set("state", slugify(state));
    if (level === "town" && city) q.set("city", slugify(city));
    return `/artisans/${trade?.slug}/rankings?${q}`;
  };
  return (
    <div className="mt-4 rounded-2xl bg-[#FFF8DC] px-4 py-3 text-[#5C4400]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1 text-sm font-extrabold">
          <Star className="h-4 w-4 text-[#E8B100]" />
          {ranking.stars} star{ranking.stars === 1 ? "" : "s"}
        </span>
        <span className="text-xs">
          {ranking.monthStars} this month · one for each paid job a customer was happy with
        </span>
      </div>
      {top.length && trade ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {top.map((p) => (
            <li key={p.level}>
              <Link
                href={href(p.level)}
                className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-bold hover:bg-white"
              >
                <Trophy className="h-3 w-3" />
                {ordinal(p.rank)} {trade.name.toLowerCase()} in {p.place}
              </Link>
            </li>
          ))}
          <li className="self-center text-xs">{ranking.periodLabel}</li>
        </ul>
      ) : null}
    </div>
  );
}

/** Reviews of the artisan's work: only from customers who paid through Rezlify for a job. */
function ServiceReviews({ shop, reviews }: { shop: ShopProfile; reviews: NonNullable<ShopProfile["serviceReviews"]> }) {
  const { summary, latest } = reviews;
  return (
    <section aria-labelledby="reviews-title" className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reviews-title" className="text-lg font-extrabold">
            Reviews of their work
          </h2>
          <p className="mt-0.5 text-sm text-muted">Only from customers who paid through Rezlify for a job.</p>
        </div>
        {summary.count ? (
          <div className="flex items-center gap-2">
            <span className="text-2xl font-extrabold">{summary.average.toFixed(1)}</span>
            <span>
              <Stars value={summary.average} className="text-sm" />
              <span className="block text-xs text-muted">
                {summary.count} review{summary.count === 1 ? "" : "s"}
              </span>
            </span>
          </div>
        ) : null}
      </div>

      {latest.length === 0 ? (
        <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-sm text-muted">No reviews yet. Book {shop.name} and be the first to rate their work.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {latest.map((r) => (
            <li key={r.id} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <Stars value={r.rating} className="text-sm" />
                <span className="text-xs text-subtle">{timeAgo(r.createdAt)}</span>
              </div>
              {r.comment ? <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{r.comment}</p> : null}
              {r.photos?.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.photos.map((p) => (
                    <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className="relative block h-20 w-20 overflow-hidden rounded-xl bg-sand">
                      <Image src={p.url} alt="Photo of the finished work" fill sizes="80px" className="object-cover" />
                    </a>
                  ))}
                </div>
              ) : null}
              <p className="mt-1.5 text-xs text-muted">
                {r.reviewer.name}
                {r.service ? ` · Booked ${r.service.trade.toLowerCase()}` : ""}
              </p>
              {r.reply ? (
                <div className="mt-2 rounded-xl bg-sand px-3 py-2.5 text-sm">
                  <p className="text-xs font-bold text-ink-3">Reply from {shop.name}</p>
                  <p className="mt-0.5 whitespace-pre-line text-ink-3">{r.reply}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {summary.count > latest.length ? (
        <div className="mt-4">
          <AllReviewsButton shopSlug={shop.slug} sellerName={shop.name} count={summary.count} />
        </div>
      ) : null}
    </section>
  );
}
