"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { ShieldCheck } from "@/components/ui/Badge";
import { useUnreadCount } from "@/lib/chat";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { isArtisan, isBusiness, signOut, useSession, useSessionStatus } from "@/lib/session";
import { adminUrl, site } from "@/lib/site";
import { STUDIO_ORIGIN } from "@/lib/studio-host";
import { cn } from "@/lib/utils";

/** Everything about "me" in one list: the Account tab on phones (and a handy page on computers). */

const icon = {
  ads: <><rect x="4" y="4" width="16" height="16" rx="2.5" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  video: <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" />,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></>,
  orders: <><path d="M5 7.5h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7.5Z" /><path d="M9 10V6.5a3 3 0 0 1 6 0V10" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" />,
  messages: <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" />,
  studio: <><rect x="3" y="3" width="7.5" height="9" rx="1.8" /><rect x="13.5" y="3" width="7.5" height="5" rx="1.8" /><rect x="13.5" y="11" width="7.5" height="10" rx="1.8" /><rect x="3" y="15" width="7.5" height="6" rx="1.8" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  verify: <><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12 2.4 2.4 4.6-4.8" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8v.2" /></>,
  safety: <><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" /></>,
  doc: <><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5Z" /><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  out: <path d="M14 4.5h3.5A2 2 0 0 1 19.5 6.5v11a2 2 0 0 1-2 2H14M10 16l-4-4 4-4M6 12h9" />,
};

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

function Row({ href, label, hint, ico, badge, tone }: { href: string; label: string; hint?: string; ico: ReactNode; badge?: ReactNode; tone?: "danger" }) {
  return (
    <li>
      <Link href={href} className="flex min-h-[56px] items-center gap-3.5 px-4 py-2.5 transition-colors active:bg-sand sm:hover:bg-paper">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tone === "danger" ? "bg-danger-50 text-danger-600" : "bg-sand text-ink-3")}>
          <Svg>{ico}</Svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{label}</span>
          {hint ? <span className="block truncate text-xs text-muted">{hint}</span> : null}
        </span>
        {badge}
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-line-strong" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="m6 3.5 4.5 4.5L6 12.5" />
        </svg>
      </Link>
    </li>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-subtle">{title}</h2>
      <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">{children}</ul>
    </section>
  );
}

export function AccountHub() {
  const user = useSession();
  const status = useSessionStatus();
  const unread = useUnreadCount(user?.id ?? null);
  const router = useRouter();

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <span className="skeleton block h-24 rounded-2xl" />
        <span className="skeleton block h-56 rounded-2xl" />
      </div>
    );
  }

  const helpGroup = (
    <Group title="Help">
      <Row href="/help" label="Help centre" ico={icon.help} />
      <Row href="/safety" label="Safety tips" ico={icon.safety} />
      <Row href="/how-it-works" label="How Buy now works" ico={icon.verify} />
      <Row href="/contact" label="Contact us" ico={icon.mail} />
    </Group>
  );

  const studioGroup = (
    <Group title="Studio">
      <Row href={STUDIO_ORIGIN} label={`${site.name} Studio`} hint="Your website, products, events and forms" ico={icon.studio} />
    </Group>
  );

  const legal = (
    <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 pb-2 text-xs text-muted">
      <Link href="/about">About {site.name}</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/report">Report a scam</Link>
    </p>
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <section className="rounded-2xl border border-line bg-card p-5 text-center">
          <h1 className="text-xl font-extrabold">Welcome to {site.name}</h1>
          <p className="mt-1 text-sm text-muted">Sign in to sell, chat with sellers, save items and buy safely.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/login?next=/account" className="inline-flex h-12 items-center justify-center rounded-[10px] bg-ink text-[15px] font-semibold text-white">
              Sign in
            </Link>
            <Link href="/login?mode=register&next=/account" className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong text-[15px] font-semibold">
              Create account
            </Link>
          </div>
        </section>
        {studioGroup}
        {helpGroup}
        {legal}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {/* Me */}
      <Link
        href={isBusiness(user) && user.business ? `/shops/${user.business.slug}` : `/u/${user.id}`}
        className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 active:bg-sand sm:hover:bg-paper"
      >
        <ChatAvatar name={user.name} url={user.avatarUrl} className="h-14 w-14 text-base" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-lg font-extrabold">{user.name}</span>
            {user.isVerified ? <ShieldCheck className="h-4 w-4 shrink-0 text-brand-500" /> : null}
          </span>
          <span className="block truncate text-sm text-muted">{user.email}</span>
          <span className="mt-0.5 block text-xs font-semibold text-ink underline underline-offset-2">
            {isBusiness(user) ? "View your business page" : "View your public profile"}
          </span>
        </span>
      </Link>

      {!user.emailVerified ? (
        <Link href="/verify-email?next=/account" className="block rounded-2xl bg-sand px-4 py-3 text-sm">
          <span className="font-semibold">Confirm your email</span>
          <span className="block text-muted">Needed to post ads, chat and use Buy now.</span>
        </Link>
      ) : null}

      {studioGroup}

      <Group title="Buying">
        <Row href="/account/orders" label="Orders" hint="Buy now purchases and their status" ico={icon.orders} />
        <Row href="/account/bookings" label="Bookings" hint={isArtisan(user) ? "Requests to you, and artisans you booked" : "Artisans you booked"} ico={icon.calendar} />
        <Row href={MEET_HOME_HREF} label="Video meetings" hint="Talk face to face and share your screen" ico={icon.video} />
        <Row href="/saved" label="Saved items" ico={icon.heart} />
        <Row
          href="/messages"
          label="Messages"
          ico={icon.messages}
          badge={unread ? <span className="rounded-full bg-danger-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span> : undefined}
        />
      </Group>

      <Group title="Selling">
        <Row href="/account/ads" label="My ads" ico={icon.ads} />
        <Row href="/account/orders?tab=selling" label="Sales" hint="Orders from your buyers" ico={icon.orders} />
        <Row href="/sell" label="Post an ad" ico={icon.plus} />
        {user.isVerified ? (
          <Row
            href="/verify"
            label="Verified seller"
            ico={icon.verify}
            badge={<span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-bold text-brand-700">Verified</span>}
          />
        ) : (
          <Row
            href="/verify"
            label="Get verified"
            hint="Take Buy now payments and get the green badge"
            ico={icon.verify}
          />
        )}
      </Group>

      <Group title="Account">
        {!isBusiness(user) ? <Row href="/account/business" label="Business account" hint="Get a business page for your shop" ico={icon.ads} /> : null}
        <Row href="/account/settings" label="Settings" hint="Profile, photo, password, emails" ico={icon.settings} />
        {user.isStaff ? <Row href={adminUrl} label="Moderation" ico={icon.shield} /> : null}
      </Group>

      {helpGroup}

      <button
        type="button"
        onClick={async () => {
          await signOut();
          router.replace("/");
        }}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-card text-[15px] font-semibold text-danger-600 active:bg-danger-50"
      >
        <Svg>{icon.out}</Svg>
        Sign out
      </button>

      {legal}
    </div>
  );
}
