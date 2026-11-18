"use client";

import { useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { GlowCard, Reveal, useActiveIndex } from "./motion";
import { Store3D } from "./Store3D";

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const icons = {
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  cross: <path d="M7 7l10 10M17 7 7 17" />,
  shield: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  badge: (
    <>
      <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z" />
    </>
  ),
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  chat: <path d="M4 5.5h16v10H9l-5 4v-14Z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  page: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="3" />
      <path d="M3.5 9h17M8 13.5h4M8 16.5h8" />
    </>
  ),
  doc: (
    <>
      <path d="M7 3h7l4 4v14H7V3Z" />
      <path d="M14 3v4h4M10 12h5M10 15.5h5" />
    </>
  ),
};

function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={cn("inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]", dark ? "text-brand-200" : "text-brand-500")}>
      <span className={cn("h-px w-6", dark ? "bg-brand-200/60" : "bg-brand-500/50")} />
      {children}
    </p>
  );
}

function SectionHead({ eyebrow, title, body, dark, center }: { eyebrow: string; title: ReactNode; body?: string; dark?: boolean; center?: boolean }) {
  return (
    <Reveal className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2 className={cn("mt-4 text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-5xl", dark ? "text-white" : "text-ink")}>{title}</h2>
      {body ? <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-white/65" : "text-muted")}>{body}</p> : null}
    </Reveal>
  );
}

function StartButton({ onStart, light, className }: { onStart: () => void; light?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className={cn(
        "group inline-flex h-14 items-center justify-center gap-3 whitespace-nowrap rounded-[12px] px-7 text-base font-bold transition-[transform,background-color] duration-300 hover:-translate-y-0.5 active:translate-y-0",
        light ? "bg-white text-ink hover:bg-brand-50" : "bg-ink text-white hover:bg-ink-3",
        className,
      )}
    >
      Upgrade to a business
      <Icon className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1">{icons.arrow}</Icon>
    </button>
  );
}

function BusinessBadge({ small }: { small?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-ink font-bold text-white", small ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-[11px]")}>
      <Icon className={small ? "h-2.5 w-2.5" : "h-3 w-3"}>{icons.shield}</Icon>
      Business
    </span>
  );
}

/** A "photo" of goods made from shapes, so the page needs no pictures. */
function GoodsTile({ kind, className }: { kind: number; className?: string }) {
  const tones = ["from-brand-50 to-brand-100", "from-sand to-[#e8e4dc]", "from-brand-50 to-brand-100", "from-sand to-[#e8e4dc]"];
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br", tones[kind % 4], className)}>
      {kind % 4 === 0 ? <span className="h-[46%] w-[26%] rounded-[6px] border-[3px] border-ink bg-brand-300" /> : null}
      {kind % 4 === 1 ? (
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" aria-hidden>
          <path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3Z" fill="#054f31" />
        </svg>
      ) : null}
      {kind % 4 === 2 ? (
        <span className="relative h-[34%] w-[44%] rounded-md bg-ink-3">
          <span className="absolute -bottom-1.5 left-[-12%] h-1.5 w-[124%] rounded-b-md bg-ink-2" />
        </span>
      ) : null}
      {kind % 4 === 3 ? (
        <span className="relative h-[40%] w-[40%] rounded-full border-[5px] border-ink">
          <span className="absolute -left-2 top-1/2 h-4 w-2 -translate-y-1/2 rounded bg-ink" />
          <span className="absolute -right-2 top-1/2 h-4 w-2 -translate-y-1/2 rounded bg-ink" />
        </span>
      ) : null}
    </div>
  );
}

/** Faint grid with a soft green glow: the page's one background style. */
function GridGlow({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <div
        className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_40%,#000_15%,transparent_75%)]"
        style={{
          backgroundImage: "linear-gradient(rgb(11 15 14 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(11 15 14 / 0.06) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
      <div className="absolute -right-24 -top-24 h-[480px] w-[480px] rounded-full bg-brand-100/70 blur-[110px]" />
      <div className="absolute -bottom-40 -left-32 h-[380px] w-[380px] rounded-full bg-brand-50 blur-[100px]" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function Hero({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-line bg-card sm:rounded-[36px]">
      <GridGlow />
      <div className="relative grid items-center gap-2 px-6 pb-4 pt-10 sm:px-10 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-6 lg:px-14 lg:py-16">
        <div className="relative z-10 min-w-0">
          <div className="animate-fade-up motion-reduce:animate-none">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Business account
            </span>
          </div>
          <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: "80ms" }}>
            <h1 className="mt-6 text-[44px] font-extrabold leading-[0.98] tracking-[-0.04em] text-ink sm:text-6xl lg:text-[56px] xl:text-[64px]">
              Bring your shop <span className="text-brand-500">online.</span>
            </h1>
          </div>
          <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: "160ms" }}>
            <p className="mt-5 max-w-sm text-lg text-muted">Get found. Sell more.</p>
          </div>
          <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: "240ms" }}>
            <StartButton onStart={onStart} className="mt-8" />
          </div>
        </div>

        <Store3D className="h-[330px] min-w-0 sm:h-[440px] lg:h-[540px]" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee of business types                                           */
/* ------------------------------------------------------------------ */

const kinds = [
  "Phone and gadget shops",
  "Fashion boutiques",
  "Furniture makers",
  "Auto parts dealers",
  "Supermarkets",
  "Beauty and cosmetics",
  "Electronics stores",
  "Building materials",
  "Bookshops",
  "Shoe stores",
  "Kitchen and home",
  "Baby shops",
];

function Marquee() {
  const row = (hidden?: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden}>
      {kinds.map((k) => (
        <li key={k} className="flex items-center gap-10 whitespace-nowrap text-lg font-bold text-ink/70 sm:text-xl">
          {k}
          <span className="h-2 w-2 rotate-45 bg-brand-400" />
        </li>
      ))}
    </ul>
  );
  return (
    <section className="py-10 sm:py-14">
      <p className="text-center text-sm font-semibold text-muted">Made for every kind of shop</p>
      <div className="group relative mt-6 flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="flex animate-[marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {row()}
          {row(true)}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* What you get (bento)                                                */
/* ------------------------------------------------------------------ */

function Bento() {
  return (
    <section id="what-you-get" className="scroll-mt-24 py-12 sm:py-20">
      <SectionHead eyebrow="What you get" title={<>Everything a real shop needs to sell online.</>} body="Built for shops people can walk into. Here's what changes the day you're approved." />

      <div className="mt-10 grid gap-4 md:grid-cols-6 lg:mt-14">
        {/* Business page */}
        <Reveal className="md:col-span-4">
          <GlowCard className="h-full">
            <div className="grid h-full gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <Icon>{icons.page}</Icon>
                </span>
                <h3 className="mt-5 text-2xl font-extrabold tracking-[-0.02em]">Your own business page</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Your shop photos, opening hours, address and every ad you post, on one page. Share the link on WhatsApp, Instagram and your flyers.
                </p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-line bg-paper shadow-[var(--shadow-lift)]">
                <div className="flex items-center gap-1.5 border-b border-line bg-card px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-line-strong" />
                  <span className="h-2 w-2 rounded-full bg-line-strong" />
                  <span className="h-2 w-2 rounded-full bg-line-strong" />
                  <span className="ml-2 truncate rounded-md bg-sand px-2 py-0.5 text-[10px] text-muted">rezlify.com/shops/ade-gadgets</span>
                </div>
                <div className="relative h-20 bg-[linear-gradient(120deg,#054f31,#3a8a60)]">
                  <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_18px,rgb(255_255_255/0.08)_18px_36px)]" />
                </div>
                <div className="px-4 pb-4">
                  <div className="relative -mt-6 flex items-end gap-2">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl border-4 border-paper bg-card shadow">
                      <LogoMark className="h-7 w-7" />
                    </span>
                    <BusinessBadge small />
                  </div>
                  <p className="mt-2 text-sm font-extrabold">Ade Gadgets</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Open now · Akure, Ondo
                  </p>
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((k) => (
                      <GoodsTile key={k} kind={k} className="aspect-square" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </GlowCard>
        </Reveal>

        {/* Badge on ads */}
        <Reveal className="md:col-span-2" delay={100}>
          <GlowCard className="h-full">
            <div className="flex h-full flex-col p-6 sm:p-8">
              <h3 className="text-xl font-extrabold tracking-[-0.02em]">Your name on every ad</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Buyers see your shop name and business badge, so they pick you first.</p>
              <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-card shadow-[var(--shadow-card)] transition-transform duration-500 group-hover:-rotate-1 group-hover:scale-[1.02]">
                <GoodsTile kind={0} className="aspect-[4/3] rounded-none" />
                <div className="p-3">
                  <p className="text-sm font-bold">₦485,000</p>
                  <p className="truncate text-xs text-muted">iPhone 13, 128GB, clean</p>
                  <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-[11px] font-semibold">
                    Ade Gadgets <BusinessBadge small />
                  </div>
                </div>
              </div>
            </div>
          </GlowCard>
        </Reveal>

        {/* Directions */}
        <Reveal className="md:col-span-2">
          <GlowCard className="h-full">
            <div className="p-6 sm:p-8">
              <div className="relative h-40 overflow-hidden rounded-2xl bg-[#eef1ea]">
                <span className="absolute left-[-10%] top-[38%] h-3 w-[120%] -rotate-12 bg-white" />
                <span className="absolute left-[30%] top-[-10%] h-[120%] w-3 rotate-[8deg] bg-white" />
                <span className="absolute left-[-10%] top-[75%] h-2 w-[120%] rotate-6 bg-white/80" />
                <span className="absolute left-[8%] top-[8%] h-10 w-14 rounded-md bg-brand-100" />
                <span className="absolute bottom-[6%] right-[8%] h-12 w-16 rounded-md bg-brand-100" />
                <span className="absolute left-[58%] top-[40%]">
                  <span className="absolute left-1/2 top-[88%] h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/40 motion-safe:animate-[pin-pulse_2s_ease-out_infinite]" />
                  <svg viewBox="0 0 48 60" className="relative h-10 w-8 -translate-y-full drop-shadow-md" aria-hidden>
                    <path d="M24 58S4 38 4 22a20 20 0 0 1 40 0c0 16-20 36-20 36Z" fill="#054f31" />
                    <circle cx="24" cy="22" r="7" fill="#fff" />
                  </svg>
                </span>
                <span className="absolute bottom-3 left-3 rounded-full bg-ink px-3 py-1.5 text-[11px] font-bold text-white">Get directions</span>
              </div>
              <h3 className="mt-6 text-xl font-extrabold tracking-[-0.02em]">Buyers walk in</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Pin your shop on the map. Buyers get directions in one tap.</p>
            </div>
          </GlowCard>
        </Reveal>

        {/* Chat */}
        <Reveal className="md:col-span-2" delay={100}>
          <GlowCard className="h-full">
            <div className="p-6 sm:p-8">
              <div className="flex h-40 flex-col justify-center gap-2 rounded-2xl bg-sand p-4 text-[13px]">
                <span className="max-w-[80%] self-start rounded-2xl rounded-bl-md bg-card px-3 py-2 shadow-sm transition-transform duration-500 group-hover:-translate-y-0.5">
                  Do you have the 256GB in stock?
                </span>
                <span className="max-w-[80%] self-end rounded-2xl rounded-br-md bg-ink px-3 py-2 text-white transition-transform duration-500 group-hover:-translate-y-0.5">
                  Yes! Come to the shop today.
                </span>
                <span className="flex gap-1 self-start rounded-2xl bg-card px-3 py-2.5 shadow-sm">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-subtle" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </span>
              </div>
              <h3 className="mt-6 text-xl font-extrabold tracking-[-0.02em]">Chat with buyers</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Answer questions fast and turn chats into visits.</p>
            </div>
          </GlowCard>
        </Reveal>

        {/* Search */}
        <Reveal className="md:col-span-2" delay={200}>
          <GlowCard className="h-full">
            <div className="p-6 sm:p-8">
              <div className="flex h-40 flex-col justify-center gap-3 rounded-2xl bg-sand p-4">
                <div className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 text-[13px] text-muted shadow-sm">
                  <Icon className="h-4 w-4">{icons.search}</Icon>
                  phone shop in Akure
                </div>
                <div className="flex items-center gap-3 rounded-xl border-2 border-brand-400 bg-card px-3 py-2.5 shadow-sm transition-transform duration-500 group-hover:scale-[1.03]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
                    <LogoMark className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">Ade Gadgets</span>
                    <span className="block text-[11px] text-muted">Akure · Open now</span>
                  </span>
                  <BusinessBadge small />
                </div>
              </div>
              <h3 className="mt-6 text-xl font-extrabold tracking-[-0.02em]">Get found</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Buyers looking for what you sell find your shop, not just one ad.</p>
            </div>
          </GlowCard>
        </Reveal>

        {/* CAC */}
        <Reveal className="md:col-span-6">
          <GlowCard className="h-full">
            <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                <Icon className="h-7 w-7">{icons.doc}</Icon>
              </span>
              <div className="flex-1">
                <h3 className="text-xl font-extrabold tracking-[-0.02em]">Registered with CAC? Show it off.</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">It&apos;s optional. Add your certificate and, once we check it, a CAC badge shows on your page.</p>
              </div>
              <div className="flex gap-2">
                <BusinessBadge />
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-600">
                  <Icon className="h-3 w-3">{icons.check}</Icon>
                  CAC registered
                </span>
              </div>
            </div>
          </GlowCard>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll story: a phone that builds the business page                */
/* ------------------------------------------------------------------ */

const story = [
  {
    title: "Show your real shop",
    body: "Your storefront becomes the cover of your page, with up to 10 photos of your shop inside. Buyers know you're real before they even visit.",
  },
  {
    title: "Bring buyers to your door",
    body: "Your address, landmark and a pin on the map. One tap, and buyers have directions straight to you.",
  },
  {
    title: "Win their trust",
    body: "A business badge on your page and every ad. Add your CAC certificate for an extra badge.",
  },
];

function PhoneScreen({ step }: { step: number }) {
  return (
    <div className="relative h-full overflow-hidden bg-paper">
      {/* Cover: the storefront */}
      <div className="relative h-36 overflow-hidden bg-[#f7f1e6]">
        <div className="absolute inset-x-0 top-0 h-6 bg-brand-500" />
        <div className="absolute inset-x-0 top-6 h-5 bg-[repeating-linear-gradient(90deg,#054f31_0_16px,#fbf8f1_16px_32px)]" />
        <div className="absolute bottom-0 left-4 top-14 w-[46%] rounded-t-md border-4 border-[#e0d4bd] bg-gradient-to-br from-brand-50 to-brand-100" />
        <div className="absolute bottom-0 right-5 top-12 w-[26%] rounded-t-md border-4 border-b-0 border-[#e0d4bd] bg-brand-600" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>
      <div className="px-4">
        <div className="relative -mt-7 flex items-end justify-between">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-paper bg-card shadow">
            <LogoMark className="h-8 w-8" />
          </span>
          <span className={cn("transition-all duration-700", step >= 2 ? "scale-100 opacity-100" : "scale-75 opacity-0")}>
            <BusinessBadge />
          </span>
        </div>
        <p className="mt-2 text-base font-extrabold">Ade Gadgets</p>
        <p className="text-xs text-muted">Phones, laptops and accessories</p>

        <div className="relative mt-4 h-[300px]">
          {/* 0: photos */}
          <div className={cn("absolute inset-0 transition-all duration-700", step === 0 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
            <p className="text-xs font-bold">Shop photos</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[0, 1, 2, 3, 1, 2].map((k, i) => (
                <GoodsTile key={i} kind={k} className="aspect-square" />
              ))}
            </div>
            <p className="mt-4 text-xs font-bold">Opening hours</p>
            <p className="mt-1 text-xs text-muted">Mon – Sat, 8am – 7pm</p>
          </div>
          {/* 1: location */}
          <div className={cn("absolute inset-0 transition-all duration-700", step === 1 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
            <div className="relative h-36 overflow-hidden rounded-2xl bg-[#eef1ea]">
              <span className="absolute left-[-10%] top-[45%] h-3 w-[120%] -rotate-6 bg-white" />
              <span className="absolute left-[40%] top-[-10%] h-[120%] w-3 rotate-6 bg-white" />
              <span className="absolute left-[46%] top-[30%]">
                <span className="absolute left-1/2 top-[100%] h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/40 motion-safe:animate-[pin-pulse_2s_ease-out_infinite]" />
                <svg viewBox="0 0 48 60" className="relative h-9 w-7 -translate-y-1/2" aria-hidden>
                  <path d="M24 58S4 38 4 22a20 20 0 0 1 40 0c0 16-20 36-20 36Z" fill="#054f31" />
                  <circle cx="24" cy="22" r="7" fill="#fff" />
                </svg>
              </span>
            </div>
            <p className="mt-3 text-xs font-bold">Oba Adesida Road, Akure</p>
            <p className="text-xs text-muted">Opposite the bank, first floor</p>
            <span className="mt-3 flex h-10 items-center justify-center rounded-xl bg-ink text-xs font-bold text-white">Get directions</span>
          </div>
          {/* 2: trust */}
          <div className={cn("absolute inset-0 transition-all duration-700", step === 2 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
            <div className="space-y-2">
              {["Business checked by Rezlify", "CAC registered", "Real shop you can visit"].map((t) => (
                <div key={t} className="flex items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-xs font-semibold shadow-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white">
                    <Icon className="h-3.5 w-3.5">{icons.check}</Icon>
                  </span>
                  {t}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs font-bold">Ads from this shop</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <GoodsTile kind={0} className="aspect-[4/3]" />
              <GoodsTile kind={2} className="aspect-[4/3]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Phone({ step, className }: { step: number; className?: string }) {
  return (
    <div className={cn("relative mx-auto w-[290px] rounded-[44px] bg-ink p-3 shadow-[0_40px_80px_-30px_rgb(5_79_49/0.55),0_0_0_1px_rgb(255_255_255/0.06)_inset]", className)}>
      <span className="absolute left-1/2 top-5 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
      <div className="h-[580px] overflow-hidden rounded-[34px]">
        <PhoneScreen step={step} />
      </div>
    </div>
  );
}

function Story() {
  const { active, refs } = useActiveIndex(story.length);
  return (
    <section className="relative rounded-[28px] bg-sand px-6 py-14 sm:rounded-[36px] sm:px-10 sm:py-20 lg:px-14">
      <div>
        <SectionHead eyebrow="Your business page" title="Watch your shop come to life." body="Scroll to see how buyers will see you." />

        <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            {story.map((s, i) => (
              <div
                key={s.title}
                data-index={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="flex flex-col justify-center py-6 lg:min-h-[70vh] lg:py-0"
              >
                <div className={cn("transition-all duration-500", active === i ? "opacity-100" : "lg:opacity-35")}>
                  <span className={cn("flex h-11 w-11 items-center justify-center rounded-full text-base font-extrabold transition-colors duration-500", active === i ? "bg-ink text-white" : "bg-card text-ink")}>
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{s.title}</h3>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-muted sm:text-lg">{s.body}</p>
                </div>
                {/* On phones, each step shows its own screen */}
                <div className="mt-8 lg:hidden">
                  <Phone step={i} className="scale-90" />
                </div>
              </div>
            ))}
          </div>
          <div className="hidden lg:block">
            <div className="sticky top-[max(5.5rem,calc(50vh-302px))]">
              <div aria-hidden className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-300/30 blur-[90px]" />
              <Phone step={active} className="relative" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Personal vs business                                                */
/* ------------------------------------------------------------------ */

const wins = [
  {
    title: "Get seen more",
    body: "One shop link for WhatsApp, Instagram and your flyers. Every ad you post leads buyers back to your shop page.",
    icon: icons.search,
  },
  {
    title: "Get trusted faster",
    body: "Buyers see a business our team has checked, with a real address and photos of the shop, not a stranger.",
    icon: icons.shield,
  },
  {
    title: "Get more walk-ins",
    body: "Your map pin and one-tap directions turn people scrolling on their phones into customers at your door.",
    icon: icons.pin,
  },
  {
    title: "Look like a brand",
    body: "Your storefront as your cover, your name on every ad, and a CAC badge if you're registered.",
    icon: icons.badge,
  },
];

/** The same ad, shown the way a buyer sees it as a person and as a business. */
function AdPreview({ business }: { business?: boolean }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-card transition-transform duration-700",
        business ? "shadow-[0_30px_60px_-24px_rgb(5_79_49/0.45)] ring-2 ring-brand-500" : "opacity-80 ring-1 ring-line",
      )}
    >
      <GoodsTile kind={0} className={cn("aspect-[4/3] rounded-none", !business && "grayscale")} />
      <div className="p-3 sm:p-4">
        <p className="text-sm font-extrabold sm:text-base">₦485,000</p>
        <p className="truncate text-xs text-muted sm:text-sm">iPhone 13, 128GB, clean</p>
        <div className="mt-3 border-t border-line pt-3">
          {business ? (
            <>
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold sm:text-sm">
                Ade Gadgets <BusinessBadge small />
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-brand-600 sm:text-xs">
                <Icon className="h-3.5 w-3.5">{icons.pin}</Icon>
                Visit the shop · Akure
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold text-muted sm:text-sm">Tunde A.</p>
              <p className="mt-1 text-[11px] text-subtle sm:text-xs">Akure</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Compare({ onStart }: { onStart: () => void }) {
  return (
    <section className="py-16 sm:py-24">
      <SectionHead eyebrow="Why shops upgrade" title={<>Same ad. <span className="text-brand-500">More buyers.</span></>} body="This is what a buyer sees. Which one would you message?" center />

      {/* Side by side */}
      <Reveal className="mx-auto mt-12 max-w-3xl">
        <div className="relative grid grid-cols-2 items-center gap-3 sm:gap-8">
          <div>
            <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-subtle">As a person</p>
            <div className="sm:scale-[0.94]">
              <AdPreview />
            </div>
          </div>
          <div className="relative">
            <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-brand-500">As a business</p>
            <AdPreview business />
            <span className="absolute -right-2 top-10 rotate-6 rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold text-white shadow-lg sm:-right-6 sm:text-xs">
              Checked business
            </span>
          </div>
          <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-card shadow-[var(--shadow-lift)] sm:h-12 sm:w-12">
            <Icon className="h-5 w-5 text-brand-500">{icons.arrow}</Icon>
          </span>
        </div>
      </Reveal>

      {/* What changes */}
      <div className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2">
        {wins.map((w, i) => (
          <Reveal key={w.title} delay={(i % 2) * 100}>
            <GlowCard className="h-full">
              <div className="flex gap-4 p-6 sm:p-7">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                  <Icon className="h-6 w-6">{w.icon}</Icon>
                </span>
                <div>
                  <h3 className="text-xl font-extrabold tracking-[-0.02em]">{w.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{w.body}</p>
                </div>
              </div>
            </GlowCard>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10 text-center">
        <StartButton onStart={onStart} />
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const steps = [
  { title: "Tell us about your shop", body: "Name, what you sell and opening hours." },
  { title: "Add photos and location", body: "3 to 10 photos, including the front of your shop." },
  { title: "We check it", body: "Usually within 1–2 working days. We'll email you." },
  { title: "Go live", body: "Your business page and badge go up straight away." },
];

function HowItWorks() {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-line bg-card px-6 py-14 sm:rounded-[36px] sm:px-10 sm:py-20 lg:px-14">
      <GridGlow />
      <div className="relative">
        <SectionHead eyebrow="How it works" title="Four steps. About five minutes." />
        <div className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span aria-hidden className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-brand-300 via-line to-transparent lg:block" />
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 120}>
              <div className="relative">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-line bg-card text-lg font-extrabold text-brand-500 shadow-[var(--shadow-card)]">
                  {i + 1}
                </span>
                <p className="mt-5 text-lg font-bold">{s.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

const faqs = [
  { q: "Who can upgrade?", a: "Anyone with a real shop, office or workshop that buyers can visit." },
  { q: "Do I need a CAC certificate?", a: "No, it's optional. If you add it, we check it and add a CAC registered badge to your page." },
  { q: "What photos do I need?", a: "3 to 10 clear photos of your shop. One must show the front of your shop so buyers can recognise it when they arrive." },
  { q: "How long does the check take?", a: "Usually 1–2 working days. We'll email you as soon as it's done, and you can keep selling as normal while you wait." },
  { q: "What happens to my current ads?", a: "Once you're approved, they show your business name and badge, and appear on your business page." },
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="py-16 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHead eyebrow="Questions" title="Good to know." />
        <div className="divide-y divide-line border-y border-line">
          {faqs.map((f, i) => (
            <Reveal key={f.q} delay={i * 60}>
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-5 text-left">
                <span className="text-base font-bold sm:text-lg">{f.q}</span>
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line transition-transform duration-300", open === i && "rotate-45 bg-ink text-white")}>
                  <Icon className="h-4 w-4">
                    <path d="M12 5v14M5 12h14" />
                  </Icon>
                </span>
              </button>
              <div className={cn("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <p className="overflow-hidden pr-12 text-[15px] leading-relaxed text-muted">
                  <span className="block pb-5">{f.a}</span>
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Final call                                                          */
/* ------------------------------------------------------------------ */

function FinalCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-line bg-card px-6 py-16 text-center sm:rounded-[36px] sm:py-24">
      <GridGlow />
      <Reveal className="relative">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-card shadow-[var(--shadow-card)]">
          <LogoMark className="h-10 w-10" />
        </span>
        <h2 className="mx-auto mt-6 max-w-2xl text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
          Ready to open your shop on <span className="text-brand-500">Rezlify?</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base text-muted sm:text-lg">Takes about 5 minutes.</p>
        <StartButton onStart={onStart} className="mt-8" />
      </Reveal>
    </section>
  );
}

/** The page shown before someone applies for a business account. */
export function BusinessIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="overflow-x-clip">
      <Hero onStart={onStart} />
      <Marquee />
      <Bento />
      <Story />
      <Compare onStart={onStart} />
      <HowItWorks />
      <Faq />
      <FinalCta onStart={onStart} />
    </div>
  );
}
