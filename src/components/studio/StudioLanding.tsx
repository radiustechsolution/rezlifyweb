"use client";

import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { marketHref, studioHref } from "@/lib/studio-host";
import { StudioIcon } from "./studio-icons";
import { useStudioTheme } from "./useStudioTheme";
import { studioFaq } from "@/lib/studio-seo";

const TOOLS = [
  ["globe", "Websites", "Ready designs for businesses and churches. Change the words and pictures, then publish."],
  ["book", "Books", "Turn a recording or your writing into a book with chapters, a cover and a PDF."],
  ["photo", "Galleries", "Share photos with clients through a private link."],
  ["ticket", "Events and forms", "Free registration pages and forms, with tickets and check-in."],
  ["photo", "I Will Attend", "Guests add their photo and name to your flyer and share it."],
  ["bag", "Orders", "Sell products and books, and follow every order."],
] as const;

const STEPS = [
  ["Sign up free", "Use your email or Google. It takes a minute."],
  ["Pick a tool", "A website, a book, a gallery or a shop."],
  ["Publish and share", "Send the link on WhatsApp, Instagram or anywhere."],
];

const card = "rounded-[20px] border border-line bg-card";
const primary = "inline-flex items-center justify-center gap-2 rounded-[12px] bg-brand-500 px-5 py-3 text-[15px] font-bold text-white hover:bg-brand-600";
const secondary = "inline-flex items-center justify-center gap-2 rounded-[12px] border border-line-strong px-5 py-3 text-[15px] font-bold text-ink hover:bg-sand";

export function StudioLanding() {
  const [theme, toggleTheme] = useStudioTheme();
  const dark = theme === "dark";
  const signUp = `${studioHref("/studio/login")}?mode=register&next=${encodeURIComponent("/studio")}`;
  const signIn = `${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`;

  return (
    <div className={cn("min-h-dvh bg-white text-ink [&.builder-dark]:bg-paper", dark && "builder-dark")}>
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur [.builder-dark_&]:bg-paper/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2" aria-label="Rezlify Studio">
            <LogoMark tone={dark ? "dark" : "light"} className="size-8" title="Rezlify" />
            <span className="text-[17px] font-extrabold tracking-tight">Studio</span>
          </Link>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="flex size-10 items-center justify-center rounded-[12px] border border-line-strong hover:bg-sand">
              <StudioIcon name={dark ? "sun" : "moon"} className="size-5" />
            </button>
            <a href={signIn} className="rounded-[12px] border border-line-strong px-4 py-2 text-sm font-bold hover:bg-sand">Sign in</a>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
          <div>
            <p className="m-0 text-sm font-bold text-brand-500">Free to start</p>
            <h1 className="m-0 mt-2 text-[40px] font-extrabold leading-[1.05] tracking-tight sm:text-[56px]">Your website, books and shop. One place.</h1>
            <p className="m-0 mt-4 max-w-xl text-[17px] leading-relaxed text-muted">
              Build a website for your business or church, turn a sermon or talk into a published book, share galleries with clients, and take orders and payments.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={signUp} className={primary}>Start free <StudioIcon name="arrow" className="size-4" /></a>
              <a href="#how" className={secondary}>See how it works</a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[300px]">
            <div className="overflow-hidden rounded-[32px] border-[6px] border-line-strong bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/studio/studio-home.jpg" alt="The Rezlify Studio home on a phone, with Website, Audio, Books, Videos, Gallery and Meet" width={540} height={1169} className="block h-auto w-full" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6" aria-labelledby="book-title">
          <div className={cn(card, "grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[auto_1fr]")}>
            <div className="flex justify-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/studio/sample-cover.jpg" alt="A book cover made in Rezlify Studio" width={480} height={720} className="h-56 w-auto rounded-[8px] border border-line sm:h-72" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/studio/book-chapters.jpg" alt="Rezlify arranging a sermon into chapters" width={540} height={723} className="hidden h-72 w-auto rounded-[12px] border border-line sm:block" />
            </div>
            <div>
              <p className="m-0 flex items-center gap-2 text-sm font-bold text-brand-500"><StudioIcon name="mic" className="size-4" />Sermon to book</p>
              <h2 id="book-title" className="m-0 mt-2 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[34px]">Preached it? Now publish it.</h2>
              <p className="m-0 mt-3 text-[16px] leading-relaxed text-muted">
                Upload a recording of your sermon or talk. Rezlify writes out the message, arranges it into chapters, and writes it as a book that reads like a book. You choose the cover, check every page, then publish it to share or sell.
              </p>
              <ul className="m-0 mt-4 list-none space-y-2 p-0 text-[15px]">
                {["Recordings up to 4 hours", "You approve the chapters before anything is written", "King James verses put in where the preacher read them", "A print-ready PDF when you publish"].map((t) => (
                  <li key={t} className="flex items-start gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6" aria-labelledby="tools-title">
          <h2 id="tools-title" className="m-0 text-[26px] font-extrabold tracking-tight">Everything your work needs</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map(([icon, title, text]) => (
              <div key={title} className={cn(card, "p-5")}>
                <span className="flex size-11 items-center justify-center rounded-[12px] bg-brand-500/10 text-brand-500"><StudioIcon name={icon} className="size-5" /></span>
                <h3 className="m-0 mt-4 text-[17px] font-bold">{title}</h3>
                <p className="m-0 mt-1 text-[14px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6" aria-labelledby="how-title">
          <h2 id="how-title" className="m-0 text-[26px] font-extrabold tracking-tight">How it works</h2>
          <ol className="m-0 mt-5 grid list-none gap-3 p-0 md:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className={cn(card, "p-5")}>
                <span className="flex size-9 items-center justify-center rounded-full border border-line-strong text-sm font-extrabold">{i + 1}</span>
                <h3 className="m-0 mt-3 text-[17px] font-bold">{title}</h3>
                <p className="m-0 mt-1 text-[14px] text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-12 sm:px-6" aria-labelledby="faq-title">
          <h2 id="faq-title" className="m-0 text-[26px] font-extrabold tracking-tight">Questions</h2>
          <div className="mt-4 divide-y divide-line rounded-[20px] border border-line bg-card">
            {studioFaq.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-bold [&::-webkit-details-marker]:hidden">
                  {q}
                  <StudioIcon name="chevron" className="size-4 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="m-0 mt-2 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className={cn(card, "flex flex-col items-center gap-4 p-8 text-center")}>
            <h2 className="m-0 text-[26px] font-extrabold tracking-tight">Start your website or book today</h2>
            <p className="m-0 max-w-lg text-muted">Free to sign up. No card needed.</p>
            <a href={signUp} className={primary}>Start free <StudioIcon name="arrow" className="size-4" /></a>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6">
          <span>Rezlify Studio, by Rezlify</span>
          <nav className="flex flex-wrap gap-4" aria-label="More from Rezlify">
            <a href={marketHref("/")} className="hover:text-ink">rezlify.com</a>
            <a href={marketHref("/pricing")} className="hover:text-ink">Pricing</a>
            <a href={marketHref("/help")} className="hover:text-ink">Help</a>
            <a href={marketHref("/privacy")} className="hover:text-ink">Privacy</a>
            <a href={marketHref("/terms")} className="hover:text-ink">Terms</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
