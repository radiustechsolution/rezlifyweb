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
/* Team: a dark banner with a photo collage                            */
/* ------------------------------------------------------------------ */

const teamPoints = [
  {
    lead: "Checked",
    rest: "by a real person",
    tone: "bg-brand-200 text-brand-700",
    icon: (
      <>
        <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" />
        <path d="m8.8 12 2.2 2.2 4.2-4.4" />
      </>
    ),
  },
  {
    lead: "Help",
    rest: "with your shop page",
    tone: "bg-[#f4e3bd] text-[#7a5a12]",
    icon: (
      <>
        <rect x="3.5" y="4" width="17" height="16" rx="3" />
        <path d="M3.5 9h17M8 13.5h4M8 16.5h8" />
      </>
    ),
  },
  {
    lead: "Clear answers",
    rest: "if anything needs fixing",
    tone: "bg-[#d5e6f0] text-[#1f4f6b]",
    icon: <path d="M4 5.5h16v10H9l-5 4v-14Z" />,
  },
  {
    lead: "Keep selling",
    rest: "while you wait",
    tone: "bg-brand-100 text-brand-700",
    icon: <path d="M5 12.5 9.5 17 19 7.5" />,
  },
];

function Collage() {
  return (
    <div className="relative grid h-[380px] grid-cols-[1fr_1.15fr] gap-3 sm:h-[460px] sm:gap-4 lg:h-[520px]">
      {/* Tall photo */}
      <div className="overflow-hidden rounded-2xl bg-ink-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(30678211, 900)} alt="A member of our team at work in a Lagos office" loading="lazy" className="h-full w-full object-cover" />
      </div>

      <div className="relative">
        {/* Top tile: soft green with a chat from the team */}
        <div
          className="absolute inset-x-0 top-0 h-[58%] rounded-2xl bg-brand-50"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 72%)" }}
        >
          <div className="p-4 sm:p-5">
            <div className="max-w-[190px] rounded-2xl rounded-bl-md bg-card px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-ink shadow-[var(--shadow-card)]">
              Hi! Let&apos;s get your shop page set up.
            </div>
            <div className="ml-auto mt-2 max-w-[150px] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-white">
              Thank you!
            </div>
          </div>
        </div>
        {/* Bottom tile: photo with a slanted top */}
        <div
          className="absolute inset-x-0 bottom-0 h-[58%] overflow-hidden rounded-2xl bg-ink-3"
          style={{ clipPath: "polygon(0 28%, 100% 0, 100% 100%, 0 100%)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo(30689114, 900)} alt="A team working together in a Lagos office" loading="lazy" className="h-full w-full object-cover" />
        </div>
      </div>

      {/* Floating badge tile */}
      <div className="absolute -right-2 top-[50%] flex h-16 w-16 sm:top-[30%] sm:h-20 sm:w-20 rotate-[8deg] items-center justify-center rounded-[20px] bg-gradient-to-br from-brand-300 to-brand-500 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.6),inset_0_2px_0_rgb(255_255_255/0.35)] sm:-right-5 lg:h-24 lg:w-24">
        <svg viewBox="0 0 24 24" className="h-9 w-9 sm:h-11 sm:w-11 lg:h-12 lg:w-12" fill="none" aria-hidden>
          <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" fill="#fff" />
          <path d="m8.8 12 2.2 2.2 4.2-4.4" stroke="#054f31" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

function Team({ onStart }: { onStart: () => void }) {
  return (
    <section className="container-x py-16 sm:py-24">
      <Reveal>
        <div className="overflow-hidden rounded-[28px] bg-ink px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-16 lg:py-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <div>
              <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">A real team behind your shop</h2>
              <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-white/70">
                Our team checks every business by hand and helps you get set up. Not sure which photos to use, or how to describe your shop? Just
                ask.
              </p>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-x-6">
                {teamPoints.map((p) => (
                  <li key={p.lead} className="flex items-center gap-3 text-[16px]">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${p.tone}`}>
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        {p.icon}
                      </svg>
                    </span>
                    <span>
                      <span className="font-semibold text-white">{p.lead}</span> <span className="text-white/70">{p.rest}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex h-12 items-center justify-center rounded-[10px] bg-white px-7 text-[15px] font-bold text-ink transition-colors hover:bg-brand-50"
                >
                  Upgrade to a business
                </button>
                <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-7 text-[15px] font-bold text-white hover:bg-white/5">
                  Talk to our team
                </Link>
              </div>
            </div>
            <Collage />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

const faqs = [
  { q: "Who can upgrade to a business account?", a: "Anyone with a real shop, office or workshop that buyers can visit, from a small kiosk to a big store." },
  {
    q: "Do I need a CAC certificate?",
    a: "No, it's optional. If you're registered, add your certificate and, once our team checks it, a CAC registered badge shows on your page.",
  },
  {
    q: "What photos do I need?",
    a: "3 to 10 clear photos of your shop. One must show the front, so buyers recognise it when they arrive. Photos taken in daylight work best.",
  },
  {
    q: "How long does the check take?",
    a: "Usually 1–2 working days. We'll email you as soon as it's done, and you can keep selling as normal while you wait.",
  },
  {
    q: "What happens to the ads I already have?",
    a: "Once you're approved, they move under your business, show your business name and badge, and appear on your shop page.",
  },
  {
    q: "What if my request isn't approved?",
    a: "We'll tell you exactly why. Fix what's needed, such as a clearer storefront photo or a fuller address, and send it again.",
  },
];

function Questions() {
  const [open, setOpen] = useState(0);
  return (
    <section className="container-x pb-20 pt-4 sm:pb-28">
      <Reveal>
        <h2 className="text-center text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">Questions shops ask</h2>
      </Reveal>
      <div className="mx-auto mt-10 max-w-3xl border-t border-line sm:mt-12">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="border-b border-line">
              <h3>
                <button
                  type="button"
                  id={`faq-q-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left sm:py-6"
                >
                  <span className="text-base font-bold sm:text-lg">{f.q}</span>
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-5 w-5 shrink-0 text-ink transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h3>
              <div
                id={`faq-a-${i}`}
                role="region"
                aria-labelledby={`faq-q-${i}`}
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="overflow-hidden">
                  <p className="pb-6 pr-10 text-[16px] leading-relaxed text-ink-3">{f.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-center text-[15px] text-muted">
        Still have a question?{" "}
        <Link href="/contact" className="font-bold text-ink underline underline-offset-4">
          Talk to our team
        </Link>
      </p>
    </section>
  );
}

export function BusinessIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="bg-card">
      <Hero onStart={onStart} />
      <Reasons />
      <HowToBegin />
      <Team onStart={onStart} />
      <Questions />
    </div>
  );
}
