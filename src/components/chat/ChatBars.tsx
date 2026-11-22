"use client";

import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import type { Conversation } from "@/lib/chat";
import { formatNaira } from "@/lib/format";
import { listingHref } from "@/lib/listing-url";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * What a chat is about, under the chat header (same look as the job bar in ProjectChat):
 *   SaleBar   an ad: photo, title, price, whether it's still available; Buy now for the buyer
 *   PostBar   a feed post
 * A chat with neither just has the person in the header.
 */

const button = "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-semibold";

function Thumb({ url, children }: { url: string | null; children?: React.ReactNode }) {
  return (
    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card text-ink-3 ring-1 ring-line">
      {url ? <SafeImage src={url} alt="" fill sizes="40px" className="object-cover" fallback={children ?? null} /> : children}
    </span>
  );
}

export function SaleBar({ conversation: c }: { conversation: Conversation }) {
  const listing = c.listing!;
  const selling = c.role === "selling";
  const sold = listing.status === "sold";
  const pill = listing.isAvailable
    ? { text: selling ? "Your ad" : "Available", tone: "good" }
    : { text: sold ? "Sold" : "No longer available", tone: "off" };

  return (
    <div className="border-t border-line bg-paper px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link href={listingHref(listing)} className="flex min-w-[13rem] flex-1 items-center gap-3">
          <Thumb url={listing.photoUrl} />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold">{listing.title}</span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", pill.tone === "good" ? "bg-primary-soft text-brand-700" : "bg-sand text-muted")}>
                {pill.text}
              </span>
            </span>
            <span className="block text-xs text-muted">{formatNaira(listing.price)}</span>
          </span>
        </Link>

        <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
          {listing.canBuyNow ? (
            <Link href={`/checkout/${listing.id}`} className={cn(button, "flex-1 bg-ink text-white hover:bg-ink-3 sm:flex-none")}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z" />
              </svg>
              Buy now
            </Link>
          ) : null}
          <Link href={listingHref(listing)} className={cn(button, "flex-1 border border-line-strong bg-card hover:border-ink/30 sm:flex-none")}>
            View ad
          </Link>
        </div>
      </div>
      {listing.canBuyNow ? (
        <p className="mt-1.5 text-[11px] text-muted">With Buy now, {site.name} holds your money until you confirm you&apos;ve got the item.</p>
      ) : null}
    </div>
  );
}

export function PostBar({ conversation: c }: { conversation: Conversation }) {
  const post = c.post!;
  const icon = (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );

  return (
    <div className="border-t border-line bg-paper px-3 py-2.5 sm:px-4">
      <div className="flex items-center gap-3">
        <Link href={`/posts/${post.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Thumb url={post.photoUrl}>{icon}</Thumb>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{post.excerpt}</span>
            <span className="block text-xs text-muted">{post.isMine ? "About your post" : `About ${post.byBusiness ?? c.otherUser.name.split(" ")[0]}'s post`}</span>
          </span>
        </Link>
        <Link href={`/posts/${post.id}`} className={cn(button, "shrink-0 border border-line-strong bg-card hover:border-ink/30")}>
          View post
        </Link>
      </div>
    </div>
  );
}
