import Image from "next/image";
import Link from "next/link";
import { Star } from "@/components/artisans/Star";
import { ShieldCheck } from "@/components/ui/Badge";
import { distanceLabel, type ArtisanSummary } from "@/lib/artisans";
import { modeShort } from "@/lib/trades";

/** One artisan in a list: photo, name, trade, how far, and whether they come to you. */
export function ArtisanCard({
  artisan,
  tradeSlug,
}: {
  artisan: ArtisanSummary;
  tradeSlug?: string;
}) {
  const a = artisan;
  // Show the trade they were found for first (it may be one of their extra trades).
  const trades = [a.trade, ...a.extraTrades].filter((t) => t !== null);
  const shown = trades.find((t) => t.slug === tradeSlug) ?? trades[0];
  const more = trades.length - 1;
  const where = [
    a.city,
    a.distanceKm !== null ? distanceLabel(a.distanceKm) : a.state,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/shops/${a.slug}`}
      className="group flex flex-col overflow-hidden rounded-[18px] border border-line bg-card transition-[border-color,box-shadow] hover:border-ink/20 hover:shadow-[var(--shadow-card)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        {a.coverUrl ? (
          <Image
            src={a.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}
        {a.comesToYou ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">
            Comes to you
          </span>
        ) : a.worksOnline ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
            Works online
          </span>
        ) : null}
        {a.workPhotos && a.workPhotos.length ? (
          // A peek at their best work
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
            {a.workPhotos.map((url) => (
              <span
                key={url}
                className="h-10 w-10 overflow-hidden rounded-lg ring-2 ring-white/90 shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
            ))}
            {a.projectsCount && a.projectsCount > a.workPhotos.length ? (
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                +{a.projectsCount - a.workPhotos.length}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 truncate text-[15px] font-extrabold tracking-[-0.01em]">
            {a.name}
          </h3>
          {a.owner.ratingCount ? (
            <span className="shrink-0 text-xs font-semibold">
              {a.owner.ratingAvg.toFixed(1)}{" "}
              <span className="font-normal text-muted">
                ({a.owner.ratingCount})
              </span>
            </span>
          ) : (
            <span className="shrink-0 rounded-md bg-sand px-1.5 py-0.5 text-[11px] font-semibold text-ink-3">
              New
            </span>
          )}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-3">
          {a.stars > 0 ? (
            <span
              className="inline-flex items-center gap-0.5 font-bold text-amber-600"
              title={`${a.stars} paid job${a.stars === 1 ? "" : "s"} customers were happy with`}
            >
              <Star className="h-3.5 w-3.5" />
              {a.stars}
              <span className="text-line-strong" aria-hidden>
                ·
              </span>
            </span>
          ) : null}
          {shown?.name}
          {more > 0 ? <span className="text-muted"> +{more} more</span> : null}
        </p>
        {where ? <p className="mt-1 text-xs text-muted">{where}</p> : null}

        <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
          {a.owner.isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand-700">
              <ShieldCheck
                className="h-3 w-3"
                tick="var(--color-primary-soft)"
              />
              ID verified
            </span>
          ) : null}
          {a.modes
            // "Comes to you" is already on the photo when it applies; without a location, show it as a plain tag.
            .filter(
              (m) =>
                (m !== "home" || a.comesToYou === null) &&
                (m !== "online" || a.comesToYou),
            )
            .map((m) => (
              <span
                key={m}
                className="rounded-md bg-sand px-1.5 py-0.5 text-[11px] font-medium text-ink-3"
              >
                {modeShort[m]}
              </span>
            ))}
          {a.yearsExperience ? (
            <span className="rounded-md bg-sand px-1.5 py-0.5 text-[11px] font-medium text-ink-3">
              {a.yearsExperience} yrs
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
