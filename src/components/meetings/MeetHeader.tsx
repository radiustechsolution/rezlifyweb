"use client";

import Link from "next/link";
import { useState } from "react";
import { SignInSheet } from "@/components/auth/SignInSheet";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { Logo } from "@/components/brand/Logo";
import { meetLoginHref } from "@/lib/meet-host";
import { useSession, useSessionStatus } from "@/lib/session";

/**
 * The top bar on the meetings pages.
 * site: "" on rezlify.com (links stay relative), "https://rezlify.com" on meet.rezlify.com.
 */
export function MeetHeader({ site, homeHref }: { site: string; homeHref: string }) {
  const user = useSession();
  const status = useSessionStatus();
  const [signIn, setSignIn] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-[backdrop-filter]:bg-card/85">
      <div className="container-x flex h-14 items-center gap-3 md:h-16">
        <a href={`${site}/`} aria-label="Rezlify marketplace" className="shrink-0">
          <Logo />
        </a>
        <span className="h-6 w-px bg-line" aria-hidden />
        <Link href={homeHref} className="text-[17px] font-bold tracking-tight text-ink-3 hover:text-ink">
          Meet
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <a
            href={`${site}/`}
            className="hidden h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-ink-3 hover:bg-sand hover:text-ink sm:inline-flex"
          >
            Marketplace
          </a>
          {status === "loading" ? (
            <span className="skeleton h-9 w-9 rounded-full" aria-hidden />
          ) : user ? (
            <a href={`${site}/account`} aria-label={`${user.name}: your account`} className="rounded-full ring-offset-2 hover:ring-2 hover:ring-line-strong">
              <ChatAvatar name={user.name} url={user.avatarUrl} className="h-9 w-9 text-sm" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setSignIn(true)}
              className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-ink-3 hover:bg-sand hover:text-ink"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
      {signIn ? <SignInSheet emailHref={meetLoginHref()} onClose={() => setSignIn(false)} onSignedIn={() => setSignIn(false)} /> : null}
    </header>
  );
}
