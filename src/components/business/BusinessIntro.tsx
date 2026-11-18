"use client";

/**
 * The page people see before they apply for a business account.
 * Being rebuilt one section at a time, starting with the hero.
 */

import Link from "next/link";
import { Reveal } from "./motion";
import { useState } from "react";
import { ApprovedArt, FormArt, PhotosArt, ShopLinkArt, TrustArt, WalkInArt } from "./ReasonArt";

const photo = (id: number, width = 1920) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

function StartButton({ onStart, className = "" }: { onStart: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className={`inline-flex h-12 items-center justify-center whitespace-nowrap rounded-[10px] bg-ink px-7 text-[15px] font-bold text-white transition-colors hover:bg-ink-3 ${className}`}
    >
      Upgrade to a business
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: a full-width photo with a white card on it                    */
/* ------------------------------------------------------------------ */

function Hero({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative">
      {/* Photo */}
      <div className="relative h-[300px] overflow-hidden bg-sand sm:h-[420px] lg:h-[600px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo(10375824)}
          srcSet={`${photo(10375824, 960)} 960w, ${photo(10375824, 1600)} 1600w, ${photo(10375824, 2400)} 2400w`}
          sizes="100vw"
          alt="A shop owner smiling outside her shop"
          fetchPriority="high"
          className="h-full w-full object-cover object-[center_30%] lg:object-[70%_30%]"
        />
        {/* Soft shade on the left so the card sits well on any photo */}
        <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-black/25 via-black/5 to-transparent lg:block" />
      </div>

      {/* Card: overlaps the photo on phones, sits on it on desktop */}
      <div className="container-x relative -mt-16 sm:-mt-24 lg:absolute lg:inset-x-0 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2">
        <div className="animate-fade-up rounded-2xl bg-card p-6 shadow-[0_24px_60px_-20px_rgb(11_15_14/0.35)] motion-reduce:animate-none sm:p-9 lg:max-w-[520px] lg:p-11">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-500">Rezlify for business</p>
          <h1 className="mt-3 text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[40px] lg:text-[46px]">
            Bring your shop online. Get found. Sell more.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-[17px]">
            Give buyers a reason to choose you: your own shop page, a business badge on every ad, and directions straight to your door.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <StartButton onStart={onStart} />
            <span className="text-sm text-muted">Takes about 5 minutes</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Reasons: three photo-led reasons to upgrade                         */
/* ------------------------------------------------------------------ */

const reasons = [
  {
    Art: ShopLinkArt,
    bg: "bg-[#e3f0e7]",
    title: "Your shop, one link away",
    body: "A shop page with your photos, opening hours and every ad you post. Share it on WhatsApp, Instagram and your flyers.",
  },
  {
    Art: TrustArt,
    bg: "bg-[#f4eddc]",
    title: "Trusted before they visit",
    body: "Our team checks every business. Your name and business badge show on every ad, so buyers pick you over strangers.",
  },
  {
    Art: WalkInArt,
    bg: "bg-[#e7ece2]",
    title: "More buyers at your door",
    body: "Your address and a pin on the map give buyers one-tap directions, turning people scrolling on their phones into walk-ins.",
  },
];

function Reasons() {
  return (
    <section className="container-x py-16 sm:py-24">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">Reasons shops upgrade</h2>
        <p className="mt-3 text-base text-muted sm:text-lg">Built for shops people can walk into, from phone shops to boutiques.</p>
      </Reveal>
      <div className="mt-10 grid gap-10 sm:mt-14 md:grid-cols-3 md:gap-8">
        {reasons.map((r, i) => (
          <Reveal key={r.title} delay={i * 120}>
            <article className="group">
              <div className={`aspect-[4/3] overflow-hidden rounded-2xl ${r.bg}`}>
                <div className="h-full w-full p-4 transition-transform duration-700 group-hover:scale-[1.04] sm:p-6">
                  <r.Art />
                </div>
              </div>
              <h3 className="mt-5 text-xl font-extrabold tracking-[-0.02em]">{r.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{r.body}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How to begin: three tabs, one per step                              */
/* ------------------------------------------------------------------ */

const steps = [
  {
    tab: "About your shop",
    Art: FormArt,
    bg: "bg-[#e3f0e7]",
    body: [
      "Start with the basics: your business name, what you sell and when you're open.",
      "Use the name buyers already know you by, so they recognise you on Rezlify.",
    ],
    help: "The form takes you one step at a time and tells you straight away if anything is missing.",
  },
  {
    tab: "Photos and location",
    Art: PhotosArt,
    bg: "bg-[#f4eddc]",
    body: [
      "Add 3 to 10 clear photos of your shop, including one of the front so buyers recognise it when they arrive.",
      "Then add your address and a landmark, and pin your shop on the map.",
    ],
    help: "Pin your shop with one tap while you're there, or paste its location from Google Maps.",
  },
  {
    tab: "Checked and live",
    Art: ApprovedArt,
    bg: "bg-[#e7ece2]",
    body: [
      "Our team checks every business by hand, usually within 1–2 working days.",
      "Once you're approved, your business page and badge go up straight away, and your ads show your business name.",
    ],
    help: "We'll email you as soon as it's done, and you can keep selling as normal while you wait. If something needs fixing, we'll tell you exactly what to change.",
  },
];

function HowToBegin() {
  const [active, setActive] = useState(0);
  const step = steps[active];

  return (
    <section className="container-x py-16 sm:py-24">
      <Reveal>
        <h2 className="text-center text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">How to begin</h2>
      </Reveal>

      {/* Tabs */}
      <div className="mx-auto mt-8 max-w-3xl overflow-x-auto sm:mt-10">
        <div role="tablist" aria-label="Steps" className="flex min-w-max border-b border-line sm:min-w-0 sm:justify-center">
          {steps.map((s, i) => (
            <button
              key={s.tab}
              type="button"
              role="tab"
              id={`begin-tab-${i}`}
              aria-selected={active === i}
              aria-controls="begin-panel"
              onClick={() => setActive(i)}
              className={`relative whitespace-nowrap px-4 pb-3.5 pt-1 text-[15px] font-bold transition-colors sm:px-6 sm:text-lg ${active === i ? "text-ink" : "text-subtle hover:text-muted"}`}
            >
              {s.tab}
              <span className={`absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-ink transition-opacity ${active === i ? "opacity-100" : "opacity-0"}`} />
            </button>
          ))}
        </div>
      </div>

      {/* Panel */}
      <div
        key={active}
        id="begin-panel"
        role="tabpanel"
        aria-labelledby={`begin-tab-${active}`}
        className="mx-auto mt-10 grid max-w-5xl animate-fade-up items-center gap-8 motion-reduce:animate-none sm:mt-14 md:grid-cols-2 md:gap-14"
      >
        <div className="order-2 md:order-1">
          {step.body.map((p) => (
            <p key={p} className="mt-3 text-[17px] leading-relaxed text-ink-3 first:mt-0">
              {p}
            </p>
          ))}
          <p className="mt-7 text-base font-bold">How we help you</p>
          <p className="mt-2 text-[17px] leading-relaxed text-ink-3">{step.help}</p>
          <div className="mt-7 flex items-center gap-3">
            {active < steps.length - 1 ? (
              <button type="button" onClick={() => setActive(active + 1)} className="text-[15px] font-bold underline underline-offset-4">
                Next: {steps[active + 1].tab}
              </button>
            ) : null}
          </div>
        </div>
        <div className={`order-1 aspect-[4/3] overflow-hidden rounded-2xl p-5 md:order-2 sm:p-8 ${step.bg}`}>
          <step.Art />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Support: you won't have to do it alone                              */
/* ------------------------------------------------------------------ */

function SupportPhoto({ id, alt, className, tone }: { id: number; alt: string; className?: string; tone: string }) {
  return (
    <div className={`relative ${className ?? ""}`}>
      {/* Soft colour block behind the photo */}
      <div aria-hidden className={`absolute -inset-3 translate-x-4 translate-y-4 rounded-[28px] sm:-inset-4 sm:translate-x-6 sm:translate-y-6 ${tone}`} />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-sand shadow-[0_24px_50px_-28px_rgb(11_15_14/0.45)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo(id, 800)}
          srcSet={`${photo(id, 500)} 500w, ${photo(id, 800)} 800w, ${photo(id, 1100)} 1100w`}
          sizes="(min-width: 1024px) 25vw, 45vw"
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}

function Support() {
  return (
    <section className="overflow-hidden py-16 sm:py-24">
      <div className="container-x grid items-center gap-12 lg:grid-cols-[1fr_1.35fr_1fr] lg:gap-10">
        <Reveal className="hidden lg:block">
          <SupportPhoto id={30020992} alt="A Nigerian shopkeeper inside his grocery store in Abuja" tone="bg-[#e3f0e7]" className="mr-6 translate-y-10" />
        </Reveal>

        <Reveal className="text-center" delay={100}>
          {/* Phones: both photos side by side above the text */}
          <div className="mx-auto mb-12 grid max-w-sm grid-cols-2 gap-6 lg:hidden">
            <SupportPhoto id={30020992} alt="A Nigerian shopkeeper inside his grocery store in Abuja" tone="bg-[#e3f0e7]" />
            <SupportPhoto id={33203798} alt="A smiling trader at her market stall" tone="bg-[#f4eddc]" className="translate-y-6" />
          </div>
          <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">You won&apos;t have to do it alone</h2>
          <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-ink-3">
            Our team in Akure checks every business by hand and is here to help if you get stuck. Not sure which photos to use, or how to describe your
            shop? <span className="font-semibold text-ink">Just ask.</span> We&apos;ll help you get your shop page right the first time.
          </p>
          <Link href="/contact" className="mt-7 inline-block text-[15px] font-bold text-brand-600 underline underline-offset-4 hover:text-brand-500">
            Have a question before you start? Talk to us.
          </Link>
        </Reveal>

        <Reveal className="hidden lg:block" delay={200}>
          <SupportPhoto id={33203798} alt="A smiling trader at her market stall" tone="bg-[#f4eddc]" className="ml-6 -translate-y-10" />
        </Reveal>
      </div>
    </section>
  );
}

export function BusinessIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="bg-card">
      <Hero onStart={onStart} />
      <Reasons />
      <HowToBegin />
      <Support />
    </div>
  );
}
