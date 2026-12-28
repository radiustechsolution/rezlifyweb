"use client";

import { askForSize, usePickedSize } from "@/components/item/SizePicker";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StartChatSheet, type ChatKind } from "@/components/chat/StartChatSheet";
import { ShieldCheck } from "@/components/ui/Badge";
import { toggleSaved, useIsSaved } from "@/lib/saved";
import { useSessionStatus } from "@/lib/session";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  listingId: string;
  title: string;
  /** Price in kobo, used in the share message. */
  price: number;
  canBuyNow: boolean;
  initialSaved: boolean;
  /** The signed-in user posted this ad: show "manage" instead of chat and buy. */
  isOwner?: boolean;
  /** It comes in sizes: one is picked before buying. */
  sized?: boolean;
  /**
   * "panel" for the desktop side panel, "bar" for the sticky mobile bar,
   * "share" for the row of save and share buttons on mobile.
   */
  variant?: "panel" | "bar" | "share";
  /** Wording of the ready-made chat questions. */
  kind?: ChatKind;
};

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", filled && "text-danger-500")} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3.5v11M7.5 8 12 3.5 16.5 8" />
      <path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" />
    </svg>
  );
}

function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5Zm0 17.3a7.8 7.8 0 0 1-4-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.8 7.8 0 1 1 12 19.8Zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2c0 1.2.9 2.3 1 2.5.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.3-.2Z" />
    </svg>
  );
}

const buyClass =
  "inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-amber-500 px-5 text-[15px] font-bold text-ink transition-colors hover:bg-amber-400";
const chatClass =
  "inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-ink px-5 text-[15px] font-semibold text-white transition-colors hover:bg-ink-3";

/** Compact versions for the sticky mobile bar, so both fit on narrow phones. */
const barBuyClass =
  "inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-amber-500 px-3 text-sm font-bold text-ink transition-colors active:bg-amber-400";
const barChatClass =
  "inline-flex h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-[10px] bg-ink px-3 text-sm font-semibold text-white transition-colors active:bg-ink-3";
const iconBtn =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-line-strong bg-card text-ink-3 transition-colors hover:border-ink/30 hover:text-ink";

export function ItemActions({ listingId, title, price, canBuyNow, initialSaved, isOwner = false, sized = false, variant = "panel", kind = "item" }: Props) {
  const size = usePickedSize(listingId);
  const saved = useIsSaved(listingId, initialSaved);
  const [shared, setShared] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const session = useSessionStatus();
  const router = useRouter();

  function openChat() {
    if (session === "guest") {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setChatOpen(true);
  }

  const sheet = <StartChatSheet kind={kind} listingId={listingId} title={title} open={chatOpen} onClose={() => setChatOpen(false)} />;

  const shareText = `${title} for ${formatNaira(price)} on Rezlify`;

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: shareText, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      /* user cancelled */
    }
  }

  function shareOnWhatsApp() {
    const url = window.location.href;
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`, "_blank", "noopener,noreferrer");
  }

  const whatsappBtn = (
    <button
      type="button"
      onClick={shareOnWhatsApp}
      className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
    >
      <WhatsAppIcon className="h-[18px] w-[18px]" />
      Share on WhatsApp
    </button>
  );

  // Mobile row under the price: save, WhatsApp, and the phone's share sheet.
  if (variant === "share") {
    return (
      <div>
        <div className="flex gap-2">
          {whatsappBtn}
          {!isOwner ? (
            <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"} onClick={() => void toggleSaved(listingId, saved)} className={cn(iconBtn, "h-11 w-11")}>
              <HeartIcon filled={saved} />
            </button>
          ) : null}
          <button type="button" aria-label="More ways to share" onClick={share} className={cn(iconBtn, "h-11 w-11")}>
            <ShareIcon />
          </button>
        </div>
        {shared ? <p className="mt-2 text-center text-xs font-medium text-muted">Link copied</p> : null}
      </div>
    );
  }

  const buyHref = `/checkout/${listingId}${size ? `?size=${encodeURIComponent(size)}` : ""}`;
  const needSize = (e: React.MouseEvent) => {
    if (!sized || size) return;
    e.preventDefault();
    askForSize(listingId);
  };

  if (isOwner) {
    return variant === "bar" ? (
      <Link href="/account/ads" className={cn(barChatClass, "w-full")}>
        Manage in My ads
      </Link>
    ) : (
      <div className="rounded-2xl bg-sand p-4 text-sm">
        <p className="font-bold">This is your ad</p>
        <p className="mt-0.5 text-xs text-muted">Buyers&apos; messages show up in Messages.</p>
        <div className="mt-3 flex gap-2">
          <Link href="/account/ads" className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3">
            Manage in My ads
          </Link>
          <Link href="/messages" className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] border border-line-strong bg-card text-sm font-semibold hover:bg-paper">
            Messages
          </Link>
        </div>
        <div className="mt-2 flex">{whatsappBtn}</div>
      </div>
    );
  }

  if (variant === "bar") {
    return (
      <div className="flex gap-2">
        <button type="button" onClick={openChat} className={barChatClass}>
          Chat
        </button>
        {canBuyNow ? (
          <Link href={buyHref} onClick={needSize} className={barBuyClass}>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            Buy now
          </Link>
        ) : null}
        {sheet}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {canBuyNow ? (
        <Link href={buyHref} onClick={needSize} className={cn(buyClass, "w-full")}>
          <ShieldCheck className="h-4 w-4" />
          {size ? `Buy now · size ${size}` : "Buy now"}
        </Link>
      ) : null}
      <div className="flex gap-2">
        <button type="button" onClick={openChat} className={chatClass}>
          Chat with seller
        </button>
        <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save"} onClick={() => void toggleSaved(listingId, saved)} className={iconBtn}>
          <HeartIcon filled={saved} />
        </button>
        <button type="button" aria-label="Share" onClick={share} className={iconBtn}>
          <ShareIcon />
        </button>
      </div>
      <div className="flex">{whatsappBtn}</div>
      {shared ? <p className="text-center text-xs font-medium text-muted">Link copied</p> : null}
      {sheet}
    </div>
  );
}
