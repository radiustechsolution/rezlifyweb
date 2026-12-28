"use client";

import Link from "next/link";
import { useSponsoring } from "@/lib/sponsor";

/** The card under the categories: sponsoring while it's on sale, otherwise posting an ad. */
export function SellCard() {
  const { loaded, packages } = useSponsoring();
  const selling = !loaded || packages.length > 0;

  return (
    <div className="mt-auto rounded-2xl bg-sand p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-ink">
        {selling ? "Want more buyers to see your ad?" : "Got something to sell?"}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        {selling ? "Show it in the Sponsored section, in your area or all Nigeria." : "Post an ad in 2 minutes. It's free."}
      </p>
      <Link
        href={selling ? "/account/ads" : "/sell"}
        className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink-3"
      >
        {selling ? "Sponsor an ad" : "Post an ad"}
        {selling ? <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">New</span> : null}
      </Link>
      <Link href="/account/business" className="mt-2.5 block text-center text-xs font-semibold text-ink-3 underline-offset-4 hover:text-ink hover:underline">
        Artisan or professional? Get hired
      </Link>
    </div>
  );
}
